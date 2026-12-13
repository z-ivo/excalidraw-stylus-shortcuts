import { getLanguage, moment } from "obsidian";
import type { StylusAction } from "./types";

export type Locale = "zh" | "en";

export function getLocale(): Locale {
  const obsLang = typeof getLanguage === "function" ? getLanguage() : "";
  const mom = typeof moment?.locale === "function" ? moment.locale() : "";
  const nav = navigator?.language ?? "";
  const raw = (obsLang || mom || nav).toLowerCase();
  return raw.startsWith("zh") ? "zh" : "en";
}

interface Messages {
  headerTitle: string;
  headerSub: string;
  secGeneral: string;
  enableName: string;
  enableDesc: string;
  hudName: string;
  hudDesc: string;
  colorBackToPenName: string;
  colorBackToPenDesc: string;
  secBindings: string;
  secBindingsHint: string;
  addBinding: string;
  resetBindings: string;
  resetBindingsNotice: string;
  customKeyPrefix: string;
  keyNamePlaceholder: string;
  keyFallbackPrefix: string;
  deleteBindingAria: string;
  fieldTriggerKey: string;
  unboundKey: string;
  recordKey: string;
  recordingKey: string;
  recordedNotice: (key: string) => string;
  fieldAction: string;
  secColors: string;
  secColorsHint: string;
  emptyColors: string;
  colorNamePlaceholder: string;
  colorSwatchTitle: string;
  moveUp: string;
  moveDown: string;
  deleteColor: string;
  addColor: string;
  defaultNewColorName: string;
  resetColors: string;
  resetColorsNotice: string;
  secAdvanced: string;
  oneshotDelayName: string;
  oneshotDelayDesc: string;
  debounceName: string;
  debounceDesc: string;
  inspectorName: string;
  inspectorDesc: string;
  inspectorWaiting: string;
  cmdTogglePenEraser: string;
  cmdCycleStrokeColor: string;
  hudHoldEraser: string;
  hudOneshotEraser: string;
  hudReturnedTo: (tool: string) => string;
  hudStrokeWidth: (label: string) => string;
  hudUndone: string;
  hudRedone: string;
  widthThin: string;
  widthMedium: string;
  widthBold: string;
  actions: Record<StylusAction, string>;
  tools: Record<string, string>;
}

const ZH: Messages = {
  headerTitle: "Excalidraw 触控笔侧键快捷键",
  headerSub: "独立插件 · 仅在 Excalidraw 画布激活时生效 · 更新 Excalidraw 不覆盖",
  secGeneral: "基础设置",
  enableName: "启用触控笔侧键映射",
  enableDesc: "关闭后停止拦截所有侧键事件",
  hudName: "画布顶部轻提示（HUD）",
  hudDesc: "切换工具或颜色时显示半透明短提示，跟随当前主题",
  colorBackToPenName: "切颜色时自动切回画笔",
  colorBackToPenDesc: "处于橡皮擦模式时按下切色键，自动切回自由画笔",
  secBindings: "侧键功能映射",
  secBindingsHint: "默认适配小米灵感触控笔 2 代",
  addBinding: "+ 添加按键绑定",
  resetBindings: "恢复默认侧键",
  resetBindingsNotice: "已恢复小米触控笔默认侧键配置",
  customKeyPrefix: "自定义按键",
  keyNamePlaceholder: "按键名称",
  keyFallbackPrefix: "按键",
  deleteBindingAria: "删除此绑定",
  fieldTriggerKey: "触发按键",
  unboundKey: "未绑定",
  recordKey: "录制按键",
  recordingKey: "按下侧键… (取消)",
  recordedNotice: (key) => `已录制按键：${key}`,
  fieldAction: "执行动作",
  secColors: "画笔颜色循环色板",
  secColorsHint: "点击色圆修改颜色，按顺序循环切换",
  emptyColors: "暂无颜色预设，请点击下方“添加颜色”",
  colorNamePlaceholder: "颜色名",
  colorSwatchTitle: "点击更换颜色",
  moveUp: "上移",
  moveDown: "下移",
  deleteColor: "删除颜色",
  addColor: "+ 添加颜色",
  defaultNewColorName: "紫色",
  resetColors: "恢复默认色板",
  resetColorsNotice: "已恢复默认颜色列表",
  secAdvanced: "进阶与事件探测",
  oneshotDelayName: "自动回弹橡皮抬笔延迟",
  oneshotDelayDesc: "仅“自动回弹临时橡皮”生效；0ms 擦完即回，500~800ms 可连擦多笔",
  debounceName: "按键防抖冷却",
  debounceDesc: "防止物理侧键抖动造成单次短按重复触发",
  inspectorName: "实时按键事件探测",
  inspectorDesc: "开启后按触控笔侧键，下方会显示实际收到的键值",
  inspectorWaiting: "等待按键输入… 请短按触控笔侧键",
  cmdTogglePenEraser: "Excalidraw: 画笔 ↔ 橡皮切换",
  cmdCycleStrokeColor: "Excalidraw: 循环切换画笔颜色",
  hudHoldEraser: "临时橡皮（松开切回）",
  hudOneshotEraser: "临时橡皮（抬笔自动回画笔）",
  hudReturnedTo: (tool) => `已切回 ${tool}`,
  hudStrokeWidth: (label) => `笔刷粗细：${label}`,
  hudUndone: "已撤销",
  hudRedone: "已重做",
  widthThin: "细 (1)",
  widthMedium: "中 (2)",
  widthBold: "粗 (4)",
  actions: {
    "toggle-pen-eraser": "画笔 ↔ 橡皮切换（按一下来回切）",
    "oneshot-eraser": "自动回弹临时橡皮（擦完抬笔自动回画笔）",
    "hold-eraser": "按住临时橡皮，松开切回（需支持长按的笔/键盘）",
    "cycle-stroke-color": "循环切换画笔颜色",
    "cycle-stroke-width": "循环切换笔刷粗细（细/中/粗）",
    "tool-freedraw": "切换到自由画笔",
    "tool-eraser": "切换到橡皮擦",
    "tool-selection": "切换到选择工具",
    "tool-hand": "切换到抓手（拖动画布）",
    "tool-laser": "切换到激光笔",
    undo: "撤销 (Undo)",
    redo: "重做 (Redo)",
    none: "禁用"
  },
  tools: {
    freedraw: "画笔",
    eraser: "橡皮擦",
    selection: "选择工具",
    hand: "抓手",
    laser: "激光笔",
    text: "文本",
    rectangle: "矩形",
    ellipse: "椭圆",
    diamond: "菱形",
    arrow: "箭头",
    line: "直线"
  }
};

const EN: Messages = {
  headerTitle: "Excalidraw Stylus Shortcuts",
  headerSub: "Standalone companion plugin · Active only on Excalidraw canvas · Survives Excalidraw updates",
  secGeneral: "General",
  enableName: "Enable stylus side buttons",
  enableDesc: "Turn off to stop intercepting configured stylus keys",
  hudName: "Canvas top HUD",
  hudDesc: "Show a subtle theme-adaptive toast at the top of the canvas when switching tools or colors",
  colorBackToPenName: "Return to pen on color change",
  colorBackToPenDesc: "Automatically switch back to freedraw if cycling colors while using the eraser",
  secBindings: "Button mappings",
  secBindingsHint: "Preconfigured for Xiaomi Smart Pen 2",
  addBinding: "+ Add button",
  resetBindings: "Reset defaults",
  resetBindingsNotice: "Restored default stylus button mappings",
  customKeyPrefix: "Custom button",
  keyNamePlaceholder: "Button label",
  keyFallbackPrefix: "Button",
  deleteBindingAria: "Delete mapping",
  fieldTriggerKey: "Trigger key",
  unboundKey: "Unbound",
  recordKey: "Record key",
  recordingKey: "Press button… (Cancel)",
  recordedNotice: (key) => `Recorded key: ${key}`,
  fieldAction: "Action",
  secColors: "Stroke color palette",
  secColorsHint: "Tap a swatch to edit; cycles in order",
  emptyColors: "No color presets yet. Tap Add color below.",
  colorNamePlaceholder: "Color name",
  colorSwatchTitle: "Pick color",
  moveUp: "Move up",
  moveDown: "Move down",
  deleteColor: "Delete color",
  addColor: "+ Add color",
  defaultNewColorName: "Purple",
  resetColors: "Reset palette",
  resetColorsNotice: "Restored default color palette",
  secAdvanced: "Advanced & key inspector",
  oneshotDelayName: "One-shot eraser return delay",
  oneshotDelayDesc: "Only applies to one-shot eraser. 0 ms returns immediately on lift; 500–800 ms allows multi-stroke erasing",
  debounceName: "Key debounce cooldown",
  debounceDesc: "Prevents accidental double triggers from physical button bounce",
  inspectorName: "Live key event inspector",
  inspectorDesc: "Toggle on and press a stylus button to inspect the received key and code",
  inspectorWaiting: "Waiting for key input… Short-press a stylus button.",
  cmdTogglePenEraser: "Toggle pen / eraser in Excalidraw",
  cmdCycleStrokeColor: "Cycle stroke color in Excalidraw",
  hudHoldEraser: "Temporary eraser (release to return)",
  hudOneshotEraser: "Temporary eraser (lifts back to pen)",
  hudReturnedTo: (tool) => `Back to ${tool}`,
  hudStrokeWidth: (label) => `Stroke width: ${label}`,
  hudUndone: "Undone",
  hudRedone: "Redone",
  widthThin: "Thin (1)",
  widthMedium: "Medium (2)",
  widthBold: "Bold (4)",
  actions: {
    "toggle-pen-eraser": "Toggle pen ↔ eraser",
    "oneshot-eraser": "One-shot eraser (returns on pen lift)",
    "hold-eraser": "Hold-to-erase (release to return)",
    "cycle-stroke-color": "Cycle stroke color",
    "cycle-stroke-width": "Cycle stroke width (thin / medium / bold)",
    "tool-freedraw": "Switch to freedraw pen",
    "tool-eraser": "Switch to eraser",
    "tool-selection": "Switch to selection",
    "tool-hand": "Switch to hand tool",
    "tool-laser": "Switch to laser pointer",
    undo: "Undo",
    redo: "Redo",
    none: "Disabled"
  },
  tools: {
    freedraw: "Pen",
    eraser: "Eraser",
    selection: "Selection",
    hand: "Hand",
    laser: "Laser",
    text: "Text",
    rectangle: "Rectangle",
    ellipse: "Ellipse",
    diamond: "Diamond",
    arrow: "Arrow",
    line: "Line"
  }
};

export function t(): Messages {
  return getLocale() === "zh" ? ZH : EN;
}
