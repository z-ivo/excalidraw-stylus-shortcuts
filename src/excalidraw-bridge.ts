import { App, WorkspaceLeaf } from "obsidian";
import { t } from "./i18n";
import { ColorPreset } from "./types";

export interface ExcalidrawToolState {
  type: string;
  customType?: string | null;
  locked?: boolean;
}

export interface ExcalidrawAppState {
  activeTool?: ExcalidrawToolState;
  currentItemStrokeColor?: string;
  currentItemStrokeWidth?: number;
  theme?: string;
}

export interface ExcalidrawAPI {
  getAppState: () => ExcalidrawAppState;
  setActiveTool: (tool: { type: string; locked?: boolean }) => void;
  updateScene: (scene: { appState?: Partial<ExcalidrawAppState> }) => void;
  history?: {
    undo?: () => void;
    redo?: () => void;
  };
}

export interface ActiveExcalidrawContext {
  leaf: WorkspaceLeaf;
  containerEl: HTMLElement;
  api: ExcalidrawAPI;
}

export function normalizeHex(hex: string | undefined): string {
  if (!hex) return "";
  return hex.trim().toLowerCase();
}

export function isModalOrTextInputActive(): boolean {
  if (document.querySelector(".modal-container")) {
    return true;
  }

  const active = document.activeElement as HTMLElement | null;
  if (!active) return false;

  const tag = active.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return true;
  }
  if (active.isContentEditable) {
    return true;
  }
  return false;
}

export function getActiveExcalidrawContext(app: App): ActiveExcalidrawContext | null {
  const recent = app.workspace.getMostRecentLeaf();
  const candidates: WorkspaceLeaf[] = [];
  if (recent) candidates.push(recent);

  for (const leaf of app.workspace.getLeavesOfType("excalidraw")) {
    if (leaf !== recent) candidates.push(leaf);
  }

  for (const leaf of candidates) {
    const view = leaf.view as unknown as {
      getViewType?: () => string;
      excalidrawAPI?: ExcalidrawAPI;
      containerEl?: HTMLElement;
    };
    if (view?.getViewType?.() !== "excalidraw") continue;
    if (!view.excalidrawAPI || !view.containerEl) continue;

    // Only activate when the leaf is currently visible on screen
    const rect = view.containerEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;

    // Prefer the most recent leaf; if another leaf is active and not Excalidraw, do not hijack keys
    if (recent && recent !== leaf) {
      const recentType = recent.view?.getViewType?.();
      if (recentType && recentType !== "excalidraw") {
        return null;
      }
    }

    return {
      leaf,
      containerEl: view.containerEl,
      api: view.excalidrawAPI
    };
  }

  return null;
}

export class CanvasHud {
  private el: HTMLDivElement | null = null;
  private hideTimer: number | null = null;

  show(containerEl: HTMLElement, text: string, colorDot?: string): void {
    this.clearTimer();

    if (!this.el || this.el.parentElement !== containerEl) {
      this.el?.remove();
      this.el = containerEl.createDiv({ cls: "ess-hud" });
    }

    this.el.empty();
    if (colorDot) {
      const dot = this.el.createSpan({ cls: "ess-hud-dot" });
      dot.style.backgroundColor = colorDot;
    }

    this.el.createSpan({ cls: "ess-hud-text", text });
    this.el.addClass("is-visible");

    this.hideTimer = window.setTimeout(() => {
      this.el?.removeClass("is-visible");
      this.hideTimer = null;
    }, 950);
  }

  destroy(): void {
    this.clearTimer();
    this.el?.remove();
    this.el = null;
  }

  private clearTimer(): void {
    if (this.hideTimer !== null) {
      window.clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
  }
}

export function cycleStrokeColor(
  ctx: ActiveExcalidrawContext,
  colors: ColorPreset[],
  switchToPenIfEraser: boolean
): ColorPreset | null {
  const valid = colors.filter((c) => c.hex && c.hex.trim().length > 0);
  if (valid.length === 0) return null;

  const state = ctx.api.getAppState();
  const currentHex = normalizeHex(state.currentItemStrokeColor);
  const currentIdx = valid.findIndex((c) => normalizeHex(c.hex) === currentHex);
  const next = valid[(currentIdx + 1) % valid.length];

  ctx.api.updateScene({
    appState: {
      currentItemStrokeColor: next.hex
    }
  });

  if (switchToPenIfEraser && state.activeTool?.type === "eraser") {
    ctx.api.setActiveTool({ type: "freedraw" });
  }

  return next;
}

export function cycleStrokeWidth(ctx: ActiveExcalidrawContext): { label: string; value: number } {
  const msg = t();
  const widths = [
    { label: msg.widthThin, value: 1 },
    { label: msg.widthMedium, value: 2 },
    { label: msg.widthBold, value: 4 }
  ];
  const state = ctx.api.getAppState();
  const current = state.currentItemStrokeWidth ?? 2;
  const idx = widths.findIndex((w) => w.value === current);
  const next = widths[(idx + 1) % widths.length];

  ctx.api.updateScene({
    appState: {
      currentItemStrokeWidth: next.value
    }
  });

  return next;
}

export function triggerUndoRedo(ctx: ActiveExcalidrawContext, kind: "undo" | "redo"): boolean {
  const fn = kind === "undo" ? ctx.api.history?.undo : ctx.api.history?.redo;
  if (typeof fn === "function") {
    fn();
    return true;
  }

  const target = ctx.containerEl.querySelector(".excalidraw") ?? ctx.containerEl;
  const ev = new KeyboardEvent("keydown", {
    key: "z",
    code: "KeyZ",
    ctrlKey: true,
    shiftKey: kind === "redo",
    bubbles: true,
    cancelable: true
  });
  target.dispatchEvent(ev);
  return true;
}

export function getToolDisplayName(toolType: string): string {
  return t().tools[toolType] ?? toolType;
}
