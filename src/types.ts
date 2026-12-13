import { getLocale } from "./i18n";

export type StylusAction =
  | "toggle-pen-eraser"
  | "oneshot-eraser"
  | "hold-eraser"
  | "cycle-stroke-color"
  | "cycle-stroke-width"
  | "tool-freedraw"
  | "tool-eraser"
  | "tool-selection"
  | "tool-hand"
  | "tool-laser"
  | "undo"
  | "redo"
  | "none";

export interface KeyBindingItem {
  id: string;
  label: string;
  key: string;
  code: string;
  action: StylusAction;
  enabled: boolean;
}

export interface ColorPreset {
  name: string;
  hex: string;
}

export interface StylusShortcutsSettings {
  enabled: boolean;
  bindings: KeyBindingItem[];
  colors: ColorPreset[];
  switchToPenOnColorChange: boolean;
  oneshotReturnDelayMs: number;
  showCanvasHud: boolean;
  debounceMs: number;
}

export function getDefaultColors(): ColorPreset[] {
  if (getLocale() === "zh") {
    return [
      { name: "黑色", hex: "#1e1e1e" },
      { name: "红色", hex: "#e03131" },
      { name: "蓝色", hex: "#1971c2" },
      { name: "绿色", hex: "#2f9e44" },
      { name: "橙色", hex: "#f08c00" }
    ];
  }
  return [
    { name: "Black", hex: "#1e1e1e" },
    { name: "Red", hex: "#e03131" },
    { name: "Blue", hex: "#1971c2" },
    { name: "Green", hex: "#2f9e44" },
    { name: "Orange", hex: "#f08c00" }
  ];
}

export function getDefaultBindings(): KeyBindingItem[] {
  const isZh = getLocale() === "zh";
  return [
    {
      id: "btn-lower",
      label: isZh ? "下键（靠近笔尖）" : "Lower button (near tip)",
      key: "PageDown",
      code: "PageDown",
      action: "toggle-pen-eraser",
      enabled: true
    },
    {
      id: "btn-upper",
      label: isZh ? "上键（远离笔尖）" : "Upper button (away from tip)",
      key: "PageUp",
      code: "PageUp",
      action: "cycle-stroke-color",
      enabled: true
    }
  ];
}

export function createDefaultSettings(): StylusShortcutsSettings {
  return {
    enabled: true,
    bindings: getDefaultBindings(),
    colors: getDefaultColors(),
    switchToPenOnColorChange: true,
    oneshotReturnDelayMs: 0,
    showCanvasHud: true,
    debounceMs: 60
  };
}
