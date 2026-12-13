import {
  App,
  Notice,
  PluginSettingTab,
  Setting,
  SettingDefinitionItem,
  SettingGroupItem,
  setIcon
} from "obsidian";
import { t } from "./i18n";
import type ExcalidrawStylusPlugin from "./main";
import {
  KeyBindingItem,
  StylusAction,
  StylusShortcutsSettings,
  getDefaultBindings,
  getDefaultColors
} from "./types";

const ACTION_ORDER: StylusAction[] = [
  "toggle-pen-eraser",
  "oneshot-eraser",
  "hold-eraser",
  "cycle-stroke-color",
  "cycle-stroke-width",
  "tool-freedraw",
  "tool-eraser",
  "tool-selection",
  "tool-hand",
  "tool-laser",
  "undo",
  "redo",
  "none"
];

export class StylusShortcutsSettingTab extends PluginSettingTab {
  private plugin: ExcalidrawStylusPlugin;
  private recordingBindingId: string | null = null;
  private recordHandler: ((e: KeyboardEvent) => void) | null = null;
  private inspectorActive = false;
  private inspectorHandler: ((e: KeyboardEvent) => void) | null = null;
  private inspectorLogs: string[] = [];
  private inspectorPreEl: HTMLPreElement | null = null;

  constructor(app: App, plugin: ExcalidrawStylusPlugin) {
    super(app, plugin);
    this.plugin = plugin;
    this.icon = "pen-tool";
  }

  hide(): void {
    this.stopRecording();
    this.stopInspector();
    super.hide();
  }

  getControlValue(key: string): unknown {
    return this.plugin.settings[key as keyof StylusShortcutsSettings];
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    (this.plugin.settings as unknown as Record<string, unknown>)[key] = value;
    await this.plugin.saveSettings();
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
    const msg = t();

    const bindingItems: SettingGroupItem[] = this.plugin.settings.bindings.map((binding, index) => ({
      id: `binding-${binding.id}`,
      name: binding.label || `${msg.keyFallbackPrefix} #${index + 1}`,
      desc: binding.key || binding.code || msg.unboundKey,
      aliases: ["stylus", "button", "shortcut", binding.key, binding.code].filter(Boolean),
      render: (setting: Setting) => {
        this.renderBindingRow(setting, binding, index);
      }
    }));

    const colorItems: SettingGroupItem[] = this.plugin.settings.colors.map((preset, idx) => ({
      id: `color-${idx}-${preset.hex}`,
      name: preset.name || preset.hex,
      desc: preset.hex,
      aliases: ["color", "stroke", "palette", preset.hex],
      render: (setting: Setting) => {
        this.renderColorRow(setting, preset, idx);
      }
    }));

    return [
      {
        type: "group",
        id: "general",
        heading: msg.secGeneral,
        cls: "ess-native-group",
        items: [
          {
            name: msg.enableName,
            desc: msg.enableDesc,
            aliases: ["stylus", "enable", "side button", "xiaomi"],
            control: {
              type: "toggle",
              key: "enabled",
              defaultValue: true
            }
          },
          {
            name: msg.hudName,
            desc: msg.hudDesc,
            aliases: ["hud", "toast", "indicator"],
            control: {
              type: "toggle",
              key: "showCanvasHud",
              defaultValue: true
            }
          },
          {
            name: msg.colorBackToPenName,
            desc: msg.colorBackToPenDesc,
            aliases: ["eraser", "pen", "color"],
            control: {
              type: "toggle",
              key: "switchToPenOnColorChange",
              defaultValue: true
            }
          }
        ]
      },
      {
        type: "group",
        id: "bindings",
        heading: msg.secBindings,
        cls: "ess-native-group ess-bindings-group",
        extraButtons: [
          (btn) =>
            btn
              .setIcon("plus")
              .setTooltip(msg.addBinding)
              .onClick(() => {
                this.plugin.settings.bindings.push({
                  id: `btn-${Date.now()}`,
                  label: `${msg.customKeyPrefix} ${this.plugin.settings.bindings.length + 1}`,
                  key: "",
                  code: "",
                  action: "undo",
                  enabled: true
                });
                void this.persistAndRefresh();
              }),
          (btn) =>
            btn
              .setIcon("rotate-ccw")
              .setTooltip(msg.resetBindings)
              .onClick(() => {
                this.plugin.settings.bindings = getDefaultBindings();
                new Notice(msg.resetBindingsNotice);
                void this.persistAndRefresh();
              })
        ],
        items: bindingItems
      },
      {
        type: "group",
        id: "colors",
        heading: msg.secColors,
        cls: "ess-native-group ess-colors-group",
        extraButtons: [
          (btn) =>
            btn
              .setIcon("plus")
              .setTooltip(msg.addColor)
              .onClick(() => {
                this.plugin.settings.colors.push({
                  name: msg.defaultNewColorName,
                  hex: "#9c36b5"
                });
                void this.persistAndRefresh();
              }),
          (btn) =>
            btn
              .setIcon("rotate-ccw")
              .setTooltip(msg.resetColors)
              .onClick(() => {
                this.plugin.settings.colors = getDefaultColors();
                new Notice(msg.resetColorsNotice);
                void this.persistAndRefresh();
              })
        ],
        items: colorItems
      },
      {
        type: "group",
        id: "advanced",
        heading: msg.secAdvanced,
        cls: "ess-native-group",
        items: [
          {
            name: msg.oneshotDelayName,
            desc: msg.oneshotDelayDesc,
            aliases: ["oneshot", "eraser", "delay"],
            control: {
              type: "slider",
              key: "oneshotReturnDelayMs",
              min: 0,
              max: 1500,
              step: 100,
              defaultValue: 0,
              displayFormat: (value: number) => `${value} ms`
            }
          },
          {
            name: msg.debounceName,
            desc: msg.debounceDesc,
            aliases: ["debounce", "cooldown"],
            control: {
              type: "slider",
              key: "debounceMs",
              min: 0,
              max: 300,
              step: 10,
              defaultValue: 60,
              displayFormat: (value: number) => `${value} ms`
            }
          },
          {
            id: "live-inspector",
            name: msg.inspectorName,
            desc: msg.inspectorDesc,
            aliases: ["inspector", "debug", "key event"],
            render: (setting: Setting) => {
              this.renderInspectorRow(setting);
              return () => {
                this.stopInspector();
              };
            }
          }
        ]
      }
    ];
  }

  private async persistAndRefresh(): Promise<void> {
    await this.plugin.saveSettings();
    this.update();
  }

  private renderBindingRow(setting: Setting, binding: KeyBindingItem, index: number): void {
    const msg = t();
    setting.settingEl.empty();
    setting.settingEl.addClass("ess-custom-item");
    setting.settingEl.toggleClass("is-disabled", !binding.enabled);

    const card = setting.settingEl.createDiv({ cls: "ess-binding-inner" });

    // Row 1: index badge + editable name + toggle + delete
    const topRow = card.createDiv({ cls: "ess-bind-top" });
    topRow.createSpan({ text: `${index + 1}`, cls: "ess-index-badge" });

    const nameInput = topRow.createEl("input", {
      cls: "ess-bind-name-input",
      attr: { type: "text", placeholder: msg.keyNamePlaceholder, value: binding.label }
    });
    nameInput.addEventListener("change", () => {
      binding.label = nameInput.value.trim() || `${msg.keyFallbackPrefix} #${index + 1}`;
      void this.plugin.saveSettings();
    });

    const toggleWrap = topRow.createDiv({ cls: "ess-inline-toggle" });
    const checkbox = toggleWrap.createEl("input", {
      attr: { type: "checkbox" }
    });
    checkbox.checked = binding.enabled;
    const toggleContainer = toggleWrap.createDiv({
      cls: `checkbox-container ${binding.enabled ? "is-enabled" : ""}`
    });
    toggleContainer.appendChild(checkbox);
    toggleContainer.addEventListener("click", () => {
      binding.enabled = !binding.enabled;
      checkbox.checked = binding.enabled;
      toggleContainer.toggleClass("is-enabled", binding.enabled);
      setting.settingEl.toggleClass("is-disabled", !binding.enabled);
      void this.plugin.saveSettings();
    });

    const delBtn = topRow.createEl("button", {
      cls: "clickable-icon ess-icon-btn is-danger",
      attr: { "aria-label": msg.deleteBindingAria, title: msg.deleteBindingAria }
    });
    setIcon(delBtn, "trash-2");
    delBtn.addEventListener("click", () => {
      this.plugin.settings.bindings.splice(index, 1);
      void this.persistAndRefresh();
    });

    // Row 2: Trigger key + Record button
    const keyRow = card.createDiv({ cls: "ess-bind-field" });
    keyRow.createSpan({ text: msg.fieldTriggerKey, cls: "ess-field-label" });

    const keyRight = keyRow.createDiv({ cls: "ess-key-right" });
    const keyLabel = binding.key || binding.code || msg.unboundKey;
    keyRight.createSpan({
      text: keyLabel,
      cls: `ess-key-chip ${binding.key || binding.code ? "" : "is-empty"}`
    });

    const isRecording = this.recordingBindingId === binding.id;
    const recBtn = keyRight.createEl("button", {
      text: isRecording ? msg.recordingKey : msg.recordKey,
      cls: `ess-btn ess-btn-sm ${isRecording ? "ess-btn-recording" : ""}`
    });
    recBtn.addEventListener("click", () => {
      if (this.recordingBindingId === binding.id) {
        this.stopRecording();
      } else {
        this.startRecording(binding);
      }
      this.update();
    });

    // Row 3: Action dropdown
    const actionRow = card.createDiv({ cls: "ess-bind-field" });
    actionRow.createSpan({ text: msg.fieldAction, cls: "ess-field-label" });

    const select = actionRow.createEl("select", { cls: "dropdown ess-action-select" });
    ACTION_ORDER.forEach((act) => {
      const opt = select.createEl("option", { value: act, text: msg.actions[act] });
      if (act === binding.action) opt.selected = true;
    });
    select.addEventListener("change", () => {
      binding.action = select.value as StylusAction;
      void this.plugin.saveSettings();
    });
  }

  private renderColorRow(
    setting: Setting,
    preset: { name: string; hex: string },
    idx: number
  ): void {
    const msg = t();
    setting.settingEl.empty();
    setting.settingEl.addClass("ess-custom-item");

    const row = setting.settingEl.createDiv({ cls: "ess-color-row" });
    row.createSpan({ text: `${idx + 1}`, cls: "ess-color-idx" });

    const swatchWrap = row.createEl("label", {
      cls: "ess-swatch-wrap",
      attr: { title: msg.colorSwatchTitle }
    });
    swatchWrap.style.backgroundColor = preset.hex;

    const colorInput = swatchWrap.createEl("input", {
      cls: "ess-swatch-input",
      attr: { type: "color", value: preset.hex }
    });

    const nameInput = row.createEl("input", {
      cls: "ess-color-name-input",
      attr: { type: "text", placeholder: msg.colorNamePlaceholder, value: preset.name }
    });

    const hexTag = row.createSpan({ text: preset.hex.toLowerCase(), cls: "ess-hex-tag" });

    colorInput.addEventListener("input", () => {
      preset.hex = colorInput.value;
      swatchWrap.style.backgroundColor = preset.hex;
      hexTag.textContent = preset.hex.toLowerCase();
      void this.plugin.saveSettings();
    });

    nameInput.addEventListener("change", () => {
      preset.name = nameInput.value.trim() || preset.hex;
      void this.plugin.saveSettings();
    });

    const ops = row.createDiv({ cls: "ess-color-ops" });

    const upBtn = ops.createEl("button", {
      cls: "clickable-icon ess-icon-btn",
      attr: { "aria-label": msg.moveUp, title: msg.moveUp }
    });
    setIcon(upBtn, "chevron-up");
    upBtn.disabled = idx === 0;
    upBtn.addEventListener("click", () => {
      if (idx === 0) return;
      const list = this.plugin.settings.colors;
      [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
      void this.persistAndRefresh();
    });

    const downBtn = ops.createEl("button", {
      cls: "clickable-icon ess-icon-btn",
      attr: { "aria-label": msg.moveDown, title: msg.moveDown }
    });
    setIcon(downBtn, "chevron-down");
    downBtn.disabled = idx === this.plugin.settings.colors.length - 1;
    downBtn.addEventListener("click", () => {
      const list = this.plugin.settings.colors;
      if (idx >= list.length - 1) return;
      [list[idx + 1], list[idx]] = [list[idx], list[idx + 1]];
      void this.persistAndRefresh();
    });

    const delBtn = ops.createEl("button", {
      cls: "clickable-icon ess-icon-btn is-danger",
      attr: { "aria-label": msg.deleteColor, title: msg.deleteColor }
    });
    setIcon(delBtn, "trash-2");
    delBtn.addEventListener("click", () => {
      this.plugin.settings.colors.splice(idx, 1);
      void this.persistAndRefresh();
    });
  }

  private renderInspectorRow(setting: Setting): void {
    const msg = t();
    setting.setName(msg.inspectorName).setDesc(msg.inspectorDesc);
    setting.addToggle((toggle) =>
      toggle.setValue(this.inspectorActive).onChange((on) => {
        if (on) this.startInspector();
        else this.stopInspector();
      })
    );

    const logBox = setting.settingEl.createEl("pre", {
      cls: `ess-inspector-log ${this.inspectorActive ? "" : "is-hidden"}`,
      text: this.inspectorActive ? this.inspectorLogs.join("\n") : ""
    });
    this.inspectorPreEl = logBox;
    setting.settingEl.addClass("ess-inspector-item");
  }

  private startRecording(binding: KeyBindingItem): void {
    this.stopRecording();
    this.recordingBindingId = binding.id;

    this.recordHandler = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.key === "Escape") {
        this.stopRecording();
        this.update();
        return;
      }

      binding.key = e.key;
      binding.code = e.code;
      this.stopRecording();
      new Notice(t().recordedNotice(binding.key || binding.code));
      void this.persistAndRefresh();
    };

    window.addEventListener("keydown", this.recordHandler, true);
  }

  private stopRecording(): void {
    if (this.recordHandler) {
      window.removeEventListener("keydown", this.recordHandler, true);
      this.recordHandler = null;
    }
    this.recordingBindingId = null;
  }

  private startInspector(): void {
    this.stopInspector();
    this.inspectorActive = true;
    this.inspectorLogs = [t().inspectorWaiting];
    this.inspectorPreEl?.removeClass("is-hidden");
    this.renderInspector();

    this.inspectorHandler = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const time = new Date().toLocaleTimeString();
      const line = `[${time}] key="${e.key}"  code="${e.code}"`;
      this.inspectorLogs.unshift(line);
      if (this.inspectorLogs.length > 8) {
        this.inspectorLogs.pop();
      }
      this.renderInspector();
    };

    window.addEventListener("keydown", this.inspectorHandler, true);
  }

  private stopInspector(): void {
    if (this.inspectorHandler) {
      window.removeEventListener("keydown", this.inspectorHandler, true);
      this.inspectorHandler = null;
    }
    this.inspectorActive = false;
    this.inspectorPreEl?.addClass("is-hidden");
  }

  private renderInspector(): void {
    if (!this.inspectorPreEl || !this.inspectorActive) return;
    this.inspectorPreEl.textContent = this.inspectorLogs.join("\n");
  }
}
