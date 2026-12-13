import { Plugin } from "obsidian";
import {
  ActiveExcalidrawContext,
  CanvasHud,
  cycleStrokeColor,
  cycleStrokeWidth,
  getActiveExcalidrawContext,
  getToolDisplayName,
  isModalOrTextInputActive,
  triggerUndoRedo
} from "./excalidraw-bridge";
import { t } from "./i18n";
import { StylusShortcutsSettingTab } from "./settings-tab";
import {
  KeyBindingItem,
  StylusAction,
  StylusShortcutsSettings,
  createDefaultSettings,
  getDefaultBindings,
  getDefaultColors
} from "./types";

export default class ExcalidrawStylusPlugin extends Plugin {
  settings: StylusShortcutsSettings = createDefaultSettings();

  private hud = new CanvasHud();
  private lastTriggerMap = new Map<string, number>();

  private savedToolBeforeEraser = "freedraw";
  private oneshotActive = false;
  private oneshotReturnTimer: number | null = null;
  private holdActiveKey: string | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.addSettingTab(new StylusShortcutsSettingTab(this.app, this));

    const msg = t();
    this.addCommand({
      id: "toggle-pen-eraser",
      name: msg.cmdTogglePenEraser,
      checkCallback: (checking) => {
        const ctx = getActiveExcalidrawContext(this.app);
        if (!ctx) return false;
        if (!checking) this.executeAction(ctx, "toggle-pen-eraser");
        return true;
      }
    });

    this.addCommand({
      id: "cycle-stroke-color",
      name: msg.cmdCycleStrokeColor,
      checkCallback: (checking) => {
        const ctx = getActiveExcalidrawContext(this.app);
        if (!ctx) return false;
        if (!checking) this.executeAction(ctx, "cycle-stroke-color");
        return true;
      }
    });

    this.registerDomEvent(window, "keydown", this.handleKeyDown, { capture: true });
    this.registerDomEvent(window, "keyup", this.handleKeyUp, { capture: true });
    this.registerDomEvent(window, "pointerdown", this.handlePointerDown, { capture: true });
    this.registerDomEvent(window, "pointerup", this.handlePointerUp, { capture: true });
  }

  onunload(): void {
    this.clearOneshotState();
    this.holdActiveKey = null;
    this.hud.destroy();
  }

  async loadSettings(): Promise<void> {
    const defaults = createDefaultSettings();
    const loaded = (await this.loadData()) as Partial<StylusShortcutsSettings> | null;
    this.settings = {
      ...defaults,
      ...(loaded ?? {}),
      bindings:
        Array.isArray(loaded?.bindings) && loaded.bindings.length > 0
          ? loaded.bindings
          : getDefaultBindings(),
      colors:
        Array.isArray(loaded?.colors) && loaded.colors.length > 0
          ? loaded.colors
          : getDefaultColors()
    };
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  private findMatchingBinding(e: KeyboardEvent): KeyBindingItem | undefined {
    return this.settings.bindings.find((b) => {
      if (!b.enabled || b.action === "none") return false;
      if (!b.key && !b.code) return false;
      const keyMatch = b.key ? e.key === b.key : false;
      const codeMatch = b.code ? e.code === b.code : false;
      return keyMatch || codeMatch;
    });
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (!this.settings.enabled) return;
    if (isModalOrTextInputActive()) return;

    const binding = this.findMatchingBinding(e);
    if (!binding) return;

    const ctx = getActiveExcalidrawContext(this.app);
    if (!ctx) return;

    e.preventDefault();
    e.stopPropagation();

    if (e.repeat) return;

    const now = Date.now();
    const last = this.lastTriggerMap.get(binding.id) ?? 0;
    if (this.settings.debounceMs > 0 && now - last < this.settings.debounceMs) {
      return;
    }
    this.lastTriggerMap.set(binding.id, now);

    if (binding.action === "hold-eraser") {
      this.enterHoldEraser(ctx, binding.key || binding.code);
      return;
    }

    this.executeAction(ctx, binding.action);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (!this.holdActiveKey) return;
    if (e.key !== this.holdActiveKey && e.code !== this.holdActiveKey) return;

    const ctx = getActiveExcalidrawContext(this.app);
    this.holdActiveKey = null;
    if (!ctx) return;

    e.preventDefault();
    e.stopPropagation();

    const targetTool = this.savedToolBeforeEraser || "freedraw";
    ctx.api.setActiveTool({ type: targetTool });
    this.notifyHud(ctx, getToolDisplayName(targetTool), this.getColorDotForTool(ctx, targetTool));
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (!this.oneshotActive) return;
    if (e.pointerType !== "pen" && e.pointerType !== "touch") return;
    if (this.oneshotReturnTimer !== null) {
      window.clearTimeout(this.oneshotReturnTimer);
      this.oneshotReturnTimer = null;
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.oneshotActive) return;
    if (e.pointerType !== "pen" && e.pointerType !== "touch") return;

    const ctx = getActiveExcalidrawContext(this.app);
    if (!ctx) {
      this.clearOneshotState();
      return;
    }

    if (e.target instanceof Node && !ctx.containerEl.contains(e.target)) {
      return;
    }

    const delay = Math.max(0, this.settings.oneshotReturnDelayMs);
    if (this.oneshotReturnTimer !== null) {
      window.clearTimeout(this.oneshotReturnTimer);
    }

    this.oneshotReturnTimer = window.setTimeout(() => {
      const liveCtx = getActiveExcalidrawContext(this.app);
      const restoreTool = this.savedToolBeforeEraser || "freedraw";
      this.clearOneshotState();
      if (liveCtx && liveCtx.api.getAppState().activeTool?.type === "eraser") {
        liveCtx.api.setActiveTool({ type: restoreTool });
        this.notifyHud(
          liveCtx,
          t().hudReturnedTo(getToolDisplayName(restoreTool)),
          this.getColorDotForTool(liveCtx, restoreTool)
        );
      }
    }, delay);
  };

  private enterHoldEraser(ctx: ActiveExcalidrawContext, keyToken: string): void {
    const currentTool = ctx.api.getAppState().activeTool?.type ?? "freedraw";
    if (currentTool !== "eraser") {
      this.savedToolBeforeEraser = currentTool;
    }
    this.holdActiveKey = keyToken;
    ctx.api.setActiveTool({ type: "eraser" });
    this.notifyHud(ctx, t().hudHoldEraser);
  }

  private executeAction(ctx: ActiveExcalidrawContext, action: StylusAction): void {
    const msg = t();
    const state = ctx.api.getAppState();
    const currentTool = state.activeTool?.type ?? "freedraw";

    switch (action) {
      case "toggle-pen-eraser": {
        this.clearOneshotState();
        if (currentTool === "eraser") {
          const backTool = this.savedToolBeforeEraser || "freedraw";
          ctx.api.setActiveTool({ type: backTool });
          this.notifyHud(
            ctx,
            getToolDisplayName(backTool),
            this.getColorDotForTool(ctx, backTool)
          );
        } else {
          this.savedToolBeforeEraser = currentTool;
          ctx.api.setActiveTool({ type: "eraser" });
          this.notifyHud(ctx, getToolDisplayName("eraser"));
        }
        break;
      }

      case "oneshot-eraser": {
        if (this.oneshotActive && currentTool === "eraser") {
          const backTool = this.savedToolBeforeEraser || "freedraw";
          this.clearOneshotState();
          ctx.api.setActiveTool({ type: backTool });
          this.notifyHud(
            ctx,
            getToolDisplayName(backTool),
            this.getColorDotForTool(ctx, backTool)
          );
        } else {
          if (currentTool !== "eraser") {
            this.savedToolBeforeEraser = currentTool;
          }
          this.oneshotActive = true;
          ctx.api.setActiveTool({ type: "eraser" });
          this.notifyHud(ctx, msg.hudOneshotEraser);
        }
        break;
      }

      case "cycle-stroke-color": {
        this.clearOneshotState();
        const nextColor = cycleStrokeColor(
          ctx,
          this.settings.colors,
          this.settings.switchToPenOnColorChange
        );
        if (nextColor) {
          this.notifyHud(ctx, nextColor.name || nextColor.hex, nextColor.hex);
        }
        break;
      }

      case "cycle-stroke-width": {
        const nextWidth = cycleStrokeWidth(ctx);
        this.notifyHud(ctx, msg.hudStrokeWidth(nextWidth.label));
        break;
      }

      case "tool-freedraw":
      case "tool-eraser":
      case "tool-selection":
      case "tool-hand":
      case "tool-laser": {
        this.clearOneshotState();
        const toolType = action.replace("tool-", "");
        if (toolType !== "eraser") {
          this.savedToolBeforeEraser = toolType;
        }
        ctx.api.setActiveTool({ type: toolType });
        this.notifyHud(
          ctx,
          getToolDisplayName(toolType),
          this.getColorDotForTool(ctx, toolType)
        );
        break;
      }

      case "undo": {
        triggerUndoRedo(ctx, "undo");
        this.notifyHud(ctx, msg.hudUndone);
        break;
      }

      case "redo": {
        triggerUndoRedo(ctx, "redo");
        this.notifyHud(ctx, msg.hudRedone);
        break;
      }

      case "none":
      default:
        break;
    }
  }

  private getColorDotForTool(ctx: ActiveExcalidrawContext, toolType: string): string | undefined {
    if (toolType === "freedraw") {
      return ctx.api.getAppState().currentItemStrokeColor;
    }
    return undefined;
  }

  private notifyHud(ctx: ActiveExcalidrawContext, text: string, colorDot?: string): void {
    if (!this.settings.showCanvasHud) return;
    this.hud.show(ctx.containerEl, text, colorDot);
  }

  private clearOneshotState(): void {
    this.oneshotActive = false;
    if (this.oneshotReturnTimer !== null) {
      window.clearTimeout(this.oneshotReturnTimer);
      this.oneshotReturnTimer = null;
    }
  }
}
