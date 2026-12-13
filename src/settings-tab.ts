import { App, Notice, PluginSettingTab, Setting, setIcon } from "obsidian";
import { t } from "./i18n";
import type ExcalidrawStylusPlugin from "./main";
import {
  KeyBindingItem,
  StylusAction,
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
  }

  hide(): void {
    this.stopRecording();
    this.stopInspector();
    super.hide();
  }

  display(): void {
    this.stopRecording();
    this.stopInspector();

    const msg = t();
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("ess-settings");

    // ===== Header =====
    const header = containerEl.createDiv({ cls: "ess-header" });
    header.createEl("div", { text: msg.headerTitle, cls: "ess-header-title" });
    header.createEl("div", { text: msg.headerSub, cls: "ess-header-sub" });

    // ===== General Switches =====
    this.renderSectionTitle(containerEl, msg.secGeneral);
    const generalGroup = containerEl.createDiv({ cls: "ess-card-group" });

    this.addGroupedToggle(
      generalGroup,
      msg.enableName,
      msg.enableDesc,
      this.plugin.settings.enabled,
      async (v) => {
        this.plugin.settings.enabled = v;
        await this.plugin.saveSettings();
      }
    );

    this.addGroupedToggle(
      generalGroup,
      msg.hudName,
      msg.hudDesc,
      this.plugin.settings.showCanvasHud,
      async (v) => {
        this.plugin.settings.showCanvasHud = v;
        await this.plugin.saveSettings();
      }
    );

    this.addGroupedToggle(
      generalGroup,
      msg.colorBackToPenName,
      msg.colorBackToPenDesc,
      this.plugin.settings.switchToPenOnColorChange,
      async (v) => {
        this.plugin.settings.switchToPenOnColorChange = v;
        await this.plugin.saveSettings();
      }
    );

    // ===== Key Bindings =====
    this.renderSectionTitle(containerEl, msg.secBindings, msg.secBindingsHint);

    this.plugin.settings.bindings.forEach((binding, index) => {
      this.renderBindingCard(containerEl, binding, index);
    });

    const bindingActions = containerEl.createDiv({ cls: "ess-action-bar" });
    const addBindBtn = bindingActions.createEl("button", {
      text: msg.addBinding,
      cls: "ess-btn ess-btn-primary"
    });
    addBindBtn.addEventListener("click", async () => {
      this.plugin.settings.bindings.push({
        id: `btn-${Date.now()}`,
        label: `${msg.customKeyPrefix} ${this.plugin.settings.bindings.length + 1}`,
        key: "",
        code: "",
        action: "undo",
        enabled: true
      });
      await this.plugin.saveSettings();
      this.display();
    });

    const resetBindBtn = bindingActions.createEl("button", {
      text: msg.resetBindings,
      cls: "ess-btn"
    });
    resetBindBtn.addEventListener("click", async () => {
      this.plugin.settings.bindings = getDefaultBindings();
      await this.plugin.saveSettings();
      new Notice(msg.resetBindingsNotice);
      this.display();
    });

    // ===== Color Palette =====
    this.renderSectionTitle(containerEl, msg.secColors, msg.secColorsHint);
    const colorGroup = containerEl.createDiv({ cls: "ess-card-group" });

    if (this.plugin.settings.colors.length === 0) {
      colorGroup.createDiv({ text: msg.emptyColors, cls: "ess-empty-hint" });
    } else {
      this.plugin.settings.colors.forEach((preset, idx) => {
        this.renderColorRow(colorGroup, preset, idx);
      });
    }

    const colorActions = containerEl.createDiv({ cls: "ess-action-bar" });
    const addColorBtn = colorActions.createEl("button", {
      text: msg.addColor,
      cls: "ess-btn ess-btn-primary"
    });
    addColorBtn.addEventListener("click", async () => {
      this.plugin.settings.colors.push({ name: msg.defaultNewColorName, hex: "#9c36b5" });
      await this.plugin.saveSettings();
      this.display();
    });

    const resetColorBtn = colorActions.createEl("button", {
      text: msg.resetColors,
      cls: "ess-btn"
    });
    resetColorBtn.addEventListener("click", async () => {
      this.plugin.settings.colors = getDefaultColors();
      await this.plugin.saveSettings();
      new Notice(msg.resetColorsNotice);
      this.display();
    });

    // ===== Advanced & Inspector =====
    this.renderSectionTitle(containerEl, msg.secAdvanced);
    const advGroup = containerEl.createDiv({ cls: "ess-card-group" });

    this.addGroupedSlider(
      advGroup,
      msg.oneshotDelayName,
      msg.oneshotDelayDesc,
      0,
      1500,
      100,
      this.plugin.settings.oneshotReturnDelayMs,
      "ms",
      async (v) => {
        this.plugin.settings.oneshotReturnDelayMs = v;
        await this.plugin.saveSettings();
      }
    );

    this.addGroupedSlider(
      advGroup,
      msg.debounceName,
      msg.debounceDesc,
      0,
      300,
      10,
      this.plugin.settings.debounceMs,
      "ms",
      async (v) => {
        this.plugin.settings.debounceMs = v;
        await this.plugin.saveSettings();
      }
    );

    this.addGroupedToggle(
      advGroup,
      msg.inspectorName,
      msg.inspectorDesc,
      false,
      (on) => {
        if (on) this.startInspector();
        else this.stopInspector();
      }
    );

    this.inspectorPreEl = advGroup.createEl("pre", {
      cls: "ess-inspector-log is-hidden",
      text: ""
    });
  }

  private renderSectionTitle(parentEl: HTMLElement, title: string, hint?: string): void {
    const row = parentEl.createDiv({ cls: "ess-section-head" });
    row.createSpan({ text: title, cls: "ess-section-title" });
    if (hint) {
      row.createSpan({ text: hint, cls: "ess-section-hint" });
    }
  }

  private addGroupedToggle(
    groupEl: HTMLElement,
    name: string,
    desc: string,
    value: boolean,
    onChange: (value: boolean) => void | Promise<void>
  ): void {
    const row = groupEl.createDiv({ cls: "ess-group-row" });
    const s = new Setting(row).setName(name).setDesc(desc);
    s.addToggle((toggle) => toggle.setValue(value).onChange(onChange));
  }

  private addGroupedSlider(
    groupEl: HTMLElement,
    name: string,
    desc: string,
    min: number,
    max: number,
    step: number,
    value: number,
    unit: string,
    onChange: (value: number) => void | Promise<void>
  ): void {
    const row = groupEl.createDiv({ cls: "ess-group-row ess-slider-row" });
    const top = row.createDiv({ cls: "ess-slider-top" });
    const info = top.createDiv({ cls: "ess-slider-info" });
    info.createDiv({ text: name, cls: "ess-row-title" });
    info.createDiv({ text: desc, cls: "ess-row-desc" });
    const badge = top.createSpan({ text: `${value} ${unit}`, cls: "ess-value-pill" });

    const input = row.createEl("input", {
      cls: "slider ess-range",
      attr: {
        type: "range",
        min: String(min),
        max: String(max),
        step: String(step),
        value: String(value)
      }
    });
    input.addEventListener("input", async () => {
      const v = Number(input.value);
      badge.textContent = `${v} ${unit}`;
      await onChange(v);
    });
  }

  private renderBindingCard(
    parentEl: HTMLElement,
    binding: KeyBindingItem,
    index: number
  ): void {
    const msg = t();
    const card = parentEl.createDiv({
      cls: `ess-binding-card ${binding.enabled ? "" : "is-disabled"}`
    });

    const topRow = card.createDiv({ cls: "ess-bind-top" });
    topRow.createSpan({ text: `${index + 1}`, cls: "ess-index-badge" });

    const nameInput = topRow.createEl("input", {
      cls: "ess-bind-name-input",
      attr: { type: "text", placeholder: msg.keyNamePlaceholder, value: binding.label }
    });
    nameInput.addEventListener("change", async () => {
      binding.label = nameInput.value.trim() || `${msg.keyFallbackPrefix} #${index + 1}`;
      await this.plugin.saveSettings();
    });

    const toggleWrap = topRow.createDiv({ cls: "ess-inline-toggle" });
    new Setting(toggleWrap).addToggle((toggle) =>
      toggle.setValue(binding.enabled).onChange(async (v) => {
        binding.enabled = v;
        card.toggleClass("is-disabled", !v);
        await this.plugin.saveSettings();
      })
    );

    const delBtn = topRow.createEl("button", {
      cls: "clickable-icon ess-icon-btn is-danger",
      attr: { "aria-label": msg.deleteBindingAria, title: msg.deleteBindingAria }
    });
    setIcon(delBtn, "trash-2");
    delBtn.addEventListener("click", async () => {
      this.plugin.settings.bindings.splice(index, 1);
      await this.plugin.saveSettings();
      this.display();
    });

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
        this.display();
      } else {
        this.startRecording(binding);
        this.display();
      }
    });

    const actionRow = card.createDiv({ cls: "ess-bind-field" });
    actionRow.createSpan({ text: msg.fieldAction, cls: "ess-field-label" });

    const select = actionRow.createEl("select", { cls: "dropdown ess-action-select" });
    ACTION_ORDER.forEach((act) => {
      const opt = select.createEl("option", { value: act, text: msg.actions[act] });
      if (act === binding.action) opt.selected = true;
    });
    select.addEventListener("change", async () => {
      binding.action = select.value as StylusAction;
      await this.plugin.saveSettings();
    });
  }

  private renderColorRow(
    groupEl: HTMLElement,
    preset: { name: string; hex: string },
    idx: number
  ): void {
    const msg = t();
    const row = groupEl.createDiv({ cls: "ess-group-row ess-color-row" });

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

    colorInput.addEventListener("input", async () => {
      preset.hex = colorInput.value;
      swatchWrap.style.backgroundColor = preset.hex;
      hexTag.textContent = preset.hex.toLowerCase();
      await this.plugin.saveSettings();
    });

    nameInput.addEventListener("change", async () => {
      preset.name = nameInput.value.trim() || preset.hex;
      await this.plugin.saveSettings();
    });

    const ops = row.createDiv({ cls: "ess-color-ops" });

    const upBtn = ops.createEl("button", {
      cls: "clickable-icon ess-icon-btn",
      attr: { "aria-label": msg.moveUp, title: msg.moveUp }
    });
    setIcon(upBtn, "chevron-up");
    upBtn.disabled = idx === 0;
    upBtn.addEventListener("click", async () => {
      if (idx === 0) return;
      const list = this.plugin.settings.colors;
      [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
      await this.plugin.saveSettings();
      this.display();
    });

    const downBtn = ops.createEl("button", {
      cls: "clickable-icon ess-icon-btn",
      attr: { "aria-label": msg.moveDown, title: msg.moveDown }
    });
    setIcon(downBtn, "chevron-down");
    downBtn.disabled = idx === this.plugin.settings.colors.length - 1;
    downBtn.addEventListener("click", async () => {
      const list = this.plugin.settings.colors;
      if (idx >= list.length - 1) return;
      [list[idx + 1], list[idx]] = [list[idx], list[idx + 1]];
      await this.plugin.saveSettings();
      this.display();
    });

    const delBtn = ops.createEl("button", {
      cls: "clickable-icon ess-icon-btn is-danger",
      attr: { "aria-label": msg.deleteColor, title: msg.deleteColor }
    });
    setIcon(delBtn, "trash-2");
    delBtn.addEventListener("click", async () => {
      this.plugin.settings.colors.splice(idx, 1);
      await this.plugin.saveSettings();
      this.display();
    });
  }

  private startRecording(binding: KeyBindingItem): void {
    this.stopRecording();
    this.recordingBindingId = binding.id;

    this.recordHandler = async (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.key === "Escape") {
        this.stopRecording();
        this.display();
        return;
      }

      binding.key = e.key;
      binding.code = e.code;
      this.stopRecording();
      await this.plugin.saveSettings();
      new Notice(t().recordedNotice(binding.key || binding.code));
      this.display();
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
    if (this.inspectorPreEl) {
      this.inspectorPreEl.removeClass("is-hidden");
    }
    this.renderInspector();

    this.inspectorHandler = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const time = new Date().toLocaleTimeString();
      const line = `[${time}] key="${e.key}"  code="${e.code}"  keyCode=${e.keyCode}`;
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
    if (this.inspectorPreEl) {
      this.inspectorPreEl.addClass("is-hidden");
    }
  }

  private renderInspector(): void {
    if (!this.inspectorPreEl || !this.inspectorActive) return;
    this.inspectorPreEl.textContent = this.inspectorLogs.join("\n");
  }
}
