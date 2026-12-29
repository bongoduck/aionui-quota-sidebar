<div align="center">

# AionUI Quota Sidebar

**專為 [AionUi](https://github.com/iOfficeAI/AionUi) 打造的即時多供應商 AI 額度與餘額側邊欄外掛**

<p>
  <a href="https://github.com/bongoduck/aionui-quota-sidebar/tags"><img src="https://img.shields.io/github/v/tag/bongoduck/aionui-quota-sidebar?label=version&style=flat-square&color=2f6f62" alt="Version"></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square" alt="License: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/node-%3E%3D20-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js >= 20">
  <img src="https://img.shields.io/badge/dependencies-0-2f9e6f?style=flat-square" alt="Zero Dependencies">
  <img src="https://img.shields.io/badge/i18n-13%20languages-3f4a59?style=flat-square" alt="13 Languages">
</p>

<p>
  <a href="../README.md">English</a> ·
  <strong>繁體中文</strong> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.ja-JP.md">日本語</a> ·
  <a href="README.ko-KR.md">한국어</a> ·
  <a href="README.ru-RU.md">Русский</a> ·
  <a href="README.de-DE.md">Deutsch</a> ·
  <a href="README.es-ES.md">Español</a>
</p>

<br>

<img src="assets/preview.svg" alt="AionUI Quota Sidebar" width="900">

</div>

<br>

基於 [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) 熱載入架構 — 零外部依賴、**13 種內建語系**、**內建官方重置雷達**、**事件驅動自動刷新**與 **0 ms 秒開浮窗**。

> [!TIP]
> **無需先手動安裝底座**：首次執行 `APPLY.cmd`（或 `node src/deploy.mjs apply`）會自動接上 `aionui-plugin-loader`；往後升級直接熱部署至 `<userData>/aionui-plugins/`，不再重包 `app.asar`。

---

## 核心特色

- **單頁自適應高度與平滑滑頁** — 每個已啟用供應商完整展開所有模型與額度列，搭配平滑橫向切換與自由拖曳調整頁籤順序。
- **今日刷新高亮與 4px 統一進度條** — 自然綠進度條搭配沉穩青綠「今日重置」膠囊、等寬數字對齊，以及精簡左下角狀態點＋懸停預覽卡（Antigravity 摘要預設追蹤 `Gemini Models` 主池，懸停卡與展開面板保留全部模型池）。
- **自動跟隨活躍對話與事件觸發刷新** — 自動對應目前開啟的 `/conversation/:id` 供應商，於代理回合完成後立即更新額度，並與 AionUI 13 種內建語系即時同步側邊欄語言。
- **內建官方重置雷達與一次性提醒（v1.2.0）** — 聚合 **Codex Resets · RESET / RADAR · LimitReset** 三源官方重置公告，提供單行篩選列、「更多 ▾」下拉選單與齒輪「訊息追蹤範圍」開關。偵測到新預告或今日重置時，於左下角按鈕顯示克制的冷靛藍／青綠一次性訊號（點開即消，已讀不重報）、Tooltip 底部精簡摘要與 13 語系去重桌面通知（皆可於設定開關）。
- **穩定執行與可擴充插槽** — 安全呼叫 Windows Node 22+ `.cmd`/`.bat` 代理程式、錯誤指數退避、支援側邊欄收合模式，並提供 `window.__aionQuotaRegisterTab` 擴充插槽。

---

## 支援供應商

| 供應商 | 驗證狀態 | 資料來源 |
|---|---|---|
| **Antigravity** | 已驗證（Windows 11） | 本機 `agy` CLI |
| **OpenAI Codex** | 已驗證（Windows 11） | 本機 `codex` app-server JSON-RPC |
| **Claude Code (OAuth)** | 實驗性（Beta） | 本機 OAuth 用量端點 |
| **OpenRouter / DeepSeek / SiliconFlow / Moonshot** | 實驗性（Beta） | AionUI 已設定 API 金鑰（僅限主程序讀取） |

預設僅啟用本機實際偵測到的供應商；可隨時於浮窗齒輪按鈕或統一外掛設定開關與拖曳排序。

> [!IMPORTANT]
> **安全與隱私**：AionUI 內設定的 API 金鑰嚴格只在 Electron 主程序讀取，絕不傳送至前端渲染器或寫入日誌；所有 IPC 通道均校驗 `senderFrame` 來源。

---

## 三步驟快速安裝

### 方式 A · 直接交給 AI 代理安裝（最快）
直接把本倉庫 GitHub 網址貼給 **AionUI**、**Antigravity**、**Codex CLI** 或 **Claude Code**，並傳送：
> 請幫我安裝 https://github.com/bongoduck/aionui-quota-sidebar：clone 到本機資料夾、確認 Node.js >= 20、檢查安裝腳本後執行 `node src/deploy.mjs apply`（若 AionUI 在自訂路徑請自動加上 `--asar`），並回報 status 結果。

### 方式 B · 手動三步驟安裝

#### 步驟 1 · 前置需求
- 已安裝 **[AionUi](https://github.com/iOfficeAI/AionUi)** 桌面應用程式。
- 系統 PATH 已安裝 **Node.js `>= 20`**（可用 `node -v` 確認），**免 `npm install`**。

#### 步驟 2 · 取得專案
```bash
git clone https://github.com/bongoduck/aionui-quota-sidebar.git
cd aionui-quota-sidebar
```
*（或直接從 **Releases**／**Code → Download ZIP** 下載並解壓縮。）*

#### 步驟 3 · 安裝並重啟 AionUI
- **Windows 一鍵安裝**：雙擊 `scripts/APPLY.cmd` 一鍵安裝／升級並重啟 AionUI；移除本外掛請雙擊 `scripts/UNINSTALL.cmd`。
- **跨平台指令（Windows / macOS / Linux）**：
```bash
node src/deploy.mjs apply
node src/deploy.mjs status
node src/deploy.mjs uninstall
```

---

## 支援平台

| 平台 | 狀態 | 說明 |
|---|---|---|
| **Windows 11 (x64)** | 已實機驗證 | 支援標準與可攜版 AionUI 2.2.2，內建寫入權限檢查 |
| **macOS** | 實驗性支援 | 修補 `app.asar` 後自動執行 ad-hoc `codesign` |
| **Linux** | 實驗性支援 | 自動偵測 `/opt/AionUi` 並支援 `--asar` 自訂路徑 |

---

## 常見問題與進階設定

<details>
<summary><strong>自訂 `app.asar` 或可攜版 `userData` 路徑</strong></summary>

```bash
node src/deploy.mjs apply --asar "/path/to/AionUi/resources/app.asar"
node src/deploy.mjs apply --user-data "/path/to/userData" --no-relaunch
```

</details>

<details>
<summary><strong>為什麼某些供應商沒有出現？</strong></summary>

外掛預設只顯示本機已偵測到 CLI（`agy`、`codex`）或已在 AionUI 設定金鑰的供應商。點選浮窗右上角**齒輪圖示**即可檢視偵測狀態並手動開關或拖曳排序。

</details>

<details>
<summary><strong>AionUI 更新後側邊欄不見了怎麼辦？</strong></summary>

更新 AionUI 會替換 `app.asar`。重新執行一次 `scripts/APPLY.cmd`（或 `node src/deploy.mjs apply`）即可恢復，既有的供應商順序與設定會完整保留。

</details>

---

## 同系列開源生態系

| 倉庫 | 定位 | 亮點 |
|---|---|---|
| [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) | 核心底座 | 相容 `sandbox: true` 熱載入底座＋檔案樹體驗、安全刪除保護、對話內 `/` 斜線指令 |
| **`aionui-quota-sidebar`** *(本倉庫)* | 額度監控 | 即時多供應商 AI 額度側邊欄、單頁自適應高度、今日刷新高亮、拖曳排序、13 語系 |
| [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control) | 主控中心 | 原生全畫布主控頁：本機 Ollama GPU 管理、串流工作台、活躍對話與任務、一鍵更新、外掛設定與安全刪除檢視、13 語系＋RTL |

---

## 授權條款

本專案採用 [Apache License 2.0 (Apache-2.0)](../LICENSE) 授權。
