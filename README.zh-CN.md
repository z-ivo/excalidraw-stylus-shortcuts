# Excalidraw Stylus Shortcuts（Excalidraw 触控笔侧键快捷键）

[English](./README.md) | [简体中文](./README.zh-CN.md)

一款轻量、独立的 Obsidian 伴生插件，用于在 **Excalidraw** 画布中**自定义触控笔物理侧键功能**（例如小米平板 + 小米灵感触控笔）。完全不改动 Excalidraw 插件源码，**更新 Excalidraw 不会覆盖你的配置**。

---

## 核心特性

- **完全独立、无侵入**：作为独立社区插件运行（支持移动端与桌面端，`isDesktopOnly: false`），通过 Excalidraw 对外暴露的 `excalidrawAPI` 控制画布。
- **开箱适配小米灵感触控笔 2 代**：
  - **下键短按（`PageDown`）**：**画笔 ↔ 橡皮擦**来回切换
  - **上键短按（`PageUp`）**：**循环切换画笔颜色**（黑 → 红 → 蓝 → 绿 → 橙；若当前处于橡皮擦模式，切色时自动切回画笔）
- **丰富的可自定义动作**：
  - 画笔 ↔ 橡皮切换（单击来回切）
  - 自动回弹临时橡皮（短按切橡皮，擦完抬笔自动切回原工具，支持自定义抬笔延迟以实现连续多笔擦除）
  - 按住临时橡皮、松开切回（供支持真实按住事件的触控笔/键盘使用）
  - 循环切换画笔颜色（自定义色板、取色器、颜色名称与排序）
  - 循环切换笔刷粗细（细 / 中 / 粗）
  - 直接切换工具（自由画笔、橡皮擦、选择工具、抓手、激光笔）
  - 撤销（Undo）/ 重做（Redo）
- **内置按键录制 & 实时事件探测**：在设置页点击「录制按键」按一下侧键即可自动绑定，也可开启实时探测查看 Obsidian 实际收到的 `key` 与 `code`。
- **主题自适应画布 HUD**：切换工具或颜色时，在画布顶部弹出半透明轻提示（不遮挡书写），自动跟随 Obsidian 浅色 / 深色及第三方主题。
- **安全防误触**：仅在 Excalidraw 画布激活且无弹窗/输入框聚焦时拦截按键，不影响平时阅读或编辑 Markdown 笔记。
- **中英文界面自适应**：自动跟随 Obsidian 语言设置切换简体中文或英文界面。

---

## 设置界面预览

<p align="center">
  <img src="docs/settings-tablet.png" alt="平板端设置界面预览" width="380" />
</p>

---

## 小米平板（HyperOS）使用说明

- 前置依赖：需已安装并启用 [Obsidian Excalidraw](https://github.com/zsviczian/obsidian-excalidraw-plugin) 插件。
- 在未 Root 的小米平板（HyperOS / MIUI）搭配小米灵感触控笔 2 代时：
  - 短按下键 / 上键会稳定向 Obsidian 发送 `PageDown` / `PageUp`；
  - 长按会被 HyperOS 系统层拦截用于呼出小米速记 / 区域截屏，因此推荐使用短按触发的 **「画笔 ↔ 橡皮切换」** 或 **「自动回弹临时橡皮」** + **「循环切换画笔颜色」**，无需 Root 即可获得稳定流畅的体验。

---

## 安装方式

### 方式一：Obsidian 官方社区插件市场（审核通过后）
1. 打开 **设置 → 第三方插件 → 浏览**；
2. 搜索 **Excalidraw Stylus Shortcuts**；
3. 点击 **安装** 并 **启用**。

### 方式二：通过 BRAT 插件提前安装
1. 安装社区插件 **BRAT**；
2. 在 BRAT 设置中点击 **Add Beta plugin**；
3. 填入 `z-ivo/excalidraw-stylus-shortcuts` 即可安装并自动更新。

### 方式三：手动安装
1. 前往 [最新 Release](https://github.com/z-ivo/excalidraw-stylus-shortcuts/releases/latest) 下载 `main.js`、`manifest.json`、`styles.css` 三个文件；
2. 放入 `<你的仓库>/.obsidian/plugins/excalidraw-stylus-shortcuts/` 目录；
3. 重启 Obsidian 并在 **设置 → 第三方插件** 中启用 **Excalidraw Stylus Shortcuts**。

---

## 本地构建

```bash
pnpm install
pnpm run typecheck
pnpm run build
```

---

## 开源协议

[MIT](./LICENSE) © [Ivo Zheng](https://github.com/z-ivo)
