# Excalidraw Stylus Shortcuts

[English](./README.md) | [简体中文](./README.zh-CN.md)

A lightweight, standalone Obsidian companion plugin that lets you **customize stylus side buttons** (such as the **Xiaomi Smart Pen** on Xiaomi Pad tablets) inside the **Excalidraw** canvas — without modifying a single file of the Excalidraw plugin, so Excalidraw updates will never overwrite your setup.

---

## Features

- **Zero Modification to Excalidraw**: Runs as an independent companion plugin (`isDesktopOnly: false`) communicating with Excalidraw's public runtime API (`excalidrawAPI`).
- **Preconfigured for Xiaomi Smart Pen (Gen 2)**:
  - **Lower button (`PageDown`)**: Toggle **Pen ↔ Eraser**
  - **Upper button (`PageUp`)**: **Cycle Stroke Color** (Black → Red → Blue → Green → Orange; automatically switches back to Pen if currently on Eraser)
- **Fully Customizable Button Actions**:
  - Toggle Pen ↔ Eraser
  - One-shot Auto-Return Eraser (returns to your previous tool automatically when you lift the pen, with configurable delay for multi-stroke erasing)
  - Hold-to-Erase (switch to eraser on keydown, return on keyup — for styluses/keyboards that report true hold duration)
  - Cycle Stroke Color (with editable palette, color picker, custom names, and ordering)
  - Cycle Stroke Width (Thin / Medium / Bold)
  - Direct tool switch (Freedraw, Eraser, Selection, Hand, Laser)
  - Undo / Redo
- **Built-in Key Recorder & Live Event Inspector**: Tap **Record key** in settings and press any stylus button to bind it automatically, or turn on the live inspector to see the exact `key` and `code` received by Obsidian.
- **Theme-Adaptive Canvas HUD**: Subtle, non-blocking pill notification at the top of the Excalidraw canvas that automatically follows Obsidian's light and dark themes.
- **Safe Isolation**: Only intercepts keys when an Excalidraw canvas is active and visible (normal Markdown notes, modals, and text inputs are untouched).
- **Auto Bilingual UI**: Automatically switches between English and Simplified Chinese based on your Obsidian language setting.

---

## Settings Preview

<p align="center">
  <img src="docs/settings-tablet.png" alt="Excalidraw Stylus Shortcuts Settings on Tablet" width="380" />
</p>

---

## Compatibility & Notes for Xiaomi Pad / HyperOS

- Requires the [Obsidian Excalidraw](https://github.com/zsviczian/obsidian-excalidraw-plugin) plugin to be installed and enabled.
- On **Xiaomi Pad (HyperOS / MIUI)** with **Xiaomi Smart Pen 2**:
  - Short-pressing the lower and upper side buttons sends `PageDown` and `PageUp` cleanly into Obsidian.
  - Long-pressing is intercepted at the OS level by HyperOS (`MiuiStylusShortcutManager`) for system Quick Note / Partial Screenshot, so short-press actions (**Toggle Pen ↔ Eraser** or **One-shot Auto-Return Eraser**, and **Cycle Stroke Color**) provide the most reliable experience without root.
- Works on Android tablets, iPadOS/iOS (with compatible HID styluses/keyboards), and Desktop (Windows / macOS / Linux).

---

## Installation

### Option 1: Community Plugins (once approved)
1. Open **Settings → Community plugins → Browse**.
2. Search for **Excalidraw Stylus Shortcuts**.
3. Click **Install** and **Enable**.

### Option 2: Using BRAT (Beta Reviewer's Auto-update Tool)
1. Install the **BRAT** community plugin.
2. Open BRAT settings → **Add Beta plugin**.
3. Enter `z-ivo/excalidraw-stylus-shortcuts` and click **Add Plugin**.

### Option 3: Manual Installation
1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest Release](https://github.com/z-ivo/excalidraw-stylus-shortcuts/releases/latest).
2. Create the folder `<your-vault>/.obsidian/plugins/excalidraw-stylus-shortcuts/` and place the three files inside.
3. Reload Obsidian and enable **Excalidraw Stylus Shortcuts** in **Settings → Community plugins**.

---

## Development

```bash
pnpm install
pnpm run typecheck
pnpm run build
```

---

## License

[MIT](./LICENSE) © [Ivo Zheng](https://github.com/z-ivo)
