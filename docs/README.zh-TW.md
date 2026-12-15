# AionUI 多供應商側邊欄額度監控外掛

[English](../README.md) | **繁體中文** | [简体中文](README.zh-CN.md) | [日本語](README.ja-JP.md) | [한국어](README.ko-KR.md) | [Русский](README.ru-RU.md) | [Deutsch](README.de-DE.md) | [Español](README.es-ES.md)

專為 [AionUi](https://github.com/iOfficeAI/AionUi) 打造的即時多供應商 AI 額度與餘額側邊欄外掛（基於 [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) 熱載入架構），支援 Antigravity、OpenAI Codex、Claude Code、OpenRouter、DeepSeek、SiliconFlow 與 Moonshot，內建 **13 種語言**與 **0ms 秒開浮窗**。

![AionUI Quota Sidebar 預覽](assets/preview.svg)

## 核心特色

- **單一供應商自適應完整檢視**：每個供應商依實際模型與額度列數自動撐開完整高度，搭配平滑橫向滑頁切換與自由拖曳調整頁籤順序。
- **今日刷新高亮與 4px 統一進度條**：清晰標示今日即將重置的時段與倒數時間，左側底部精簡狀態點＋懸停預覽卡不占空間。
- **自動跟隨對話與事件觸發更新**：依當前開啟的對話自動對應左下角供應商摘要，並在任務執行後自動刷新額度。
- **零重包熱載入**：首次安裝自動接上 `aionui-plugin-loader`，後續升級或移除不再動到 `app.asar`；API 金鑰僅在 Electron 主程序讀取，絕不外洩至前端。

## 快速安裝（需 Node.js >= 20，免 `npm install`）

- Windows 一鍵安裝：雙擊 `scripts/APPLY.cmd`（自動設定熱載入底座並重啟 AionUI）；移除請雙擊 `scripts/UNINSTALL.cmd`。
- 跨平台指令（Windows / macOS / Linux）：
```bash
node src/deploy.mjs apply
node src/deploy.mjs status
node src/deploy.mjs uninstall
```

## 同系列倉庫

- [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) — 熱載入底座＋三大核心體驗模組（檔案樹、安全刪除、對話內斜線指令）
- [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control) — 原生主控中心（本機 Ollama、串流工作台、活躍對話與任務、一鍵更新中心、多語外掛庫）

## 授權條款

[MIT](../LICENSE)
