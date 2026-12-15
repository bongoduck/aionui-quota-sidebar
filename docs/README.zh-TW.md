# AionUI 多供應商側邊欄額度監控插件

[English](../README.md) | **繁體中文** | [简体中文](README.zh-CN.md) | [日本語](README.ja-JP.md) | [한국어](README.ko-KR.md) | [Русский](README.ru-RU.md) | [Deutsch](README.de-DE.md) | [Español](README.es-ES.md)

專為 AionUI 打造的即時多供應商 AI 額度與餘額監控插件，支援 Antigravity、OpenAI Codex、Claude Code、OpenRouter、DeepSeek、SiliconFlow、Moonshot。預設只顯示已連接供應商，任務執行後即時自動更新，點開面板 0ms 秒開不卡頓，內建 13 種語言。

- 多供應商自動偵測與自由勾選顯示（不塞滿雜亂卡片）
- 事件驅動刷新：每次執行 AI 任務後自動更新額度，不必手動狂點
- 0ms 即時展開面板，免除 3–4 秒等待
- 支援 AionUI 全 13 種官方語系與原生對齊樣式
- 採獨立標記區塊安裝，可與其他 AionUI 插件零衝突共存

## 快速安裝（需 Node.js >= 20，免 npm install）

- Windows 一鍵安裝：雙擊 `scripts/APPLY.cmd`（自動關閉 AionUI、秒速套用並重開）；移除請雙擊 `scripts/UNINSTALL.cmd`。
- 跨平台指令（Windows / macOS / Linux）：
```bash
node src/deploy.mjs apply
node src/deploy.mjs uninstall
```

## 同系列可混裝插件（零衝突）

- [`aionui-mission-control`](../../aionui-mission-control)
- [`aionui-workspace-tree-ux`](../../aionui-workspace-tree-ux)
- [`aionui-safe-delete-hook`](../../aionui-safe-delete-hook)

## MIT 授權

[MIT](../LICENSE)
