<div align="center">

# AionUI Quota Sidebar

**Real-time multi-provider AI quota &amp; balance sidebar plugin for [AionUi](https://github.com/iOfficeAI/AionUi)**

<p>
  <a href="https://github.com/bongoduck/aionui-quota-sidebar/tags"><img src="https://img.shields.io/github/v/tag/bongoduck/aionui-quota-sidebar?label=version&style=flat-square&color=2f6f62" alt="Version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square" alt="License: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/node-%3E%3D20-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js >= 20">
  <img src="https://img.shields.io/badge/dependencies-0-2f9e6f?style=flat-square" alt="Zero Dependencies">
  <img src="https://img.shields.io/badge/i18n-13%20languages-3f4a59?style=flat-square" alt="13 Languages">
</p>

<p>
  <strong>English</strong> ·
  <a href="docs/README.zh-TW.md">繁體中文</a> ·
  <a href="docs/README.zh-CN.md">简体中文</a> ·
  <a href="docs/README.ja-JP.md">日本語</a> ·
  <a href="docs/README.ko-KR.md">한국어</a> ·
  <a href="docs/README.ru-RU.md">Русский</a> ·
  <a href="docs/README.de-DE.md">Deutsch</a> ·
  <a href="docs/README.es-ES.md">Español</a>
</p>

<p>
  <a href="#quick-start">Quick Start</a> ·
  <a href="#supported-providers">Providers</a> ·
  <a href="#platform-support">Platforms</a> ·
  <a href="#faq--troubleshooting">FAQ</a> ·
  <a href="#companion-ecosystem">Ecosystem</a>
</p>

<br>

<img src="docs/assets/preview.svg" alt="AionUI Quota Sidebar Preview" width="900">

</div>

<br>

Powered by [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) — zero external dependencies, **13 built-in languages**, **built-in official reset radar**, **event-driven task refresh**, and **instant 0 ms popup open**.

> [!TIP]
> **No Separate Loader Setup Needed**: Running `APPLY.cmd` (or `node src/deploy.mjs apply`) automatically bootstraps `aionui-plugin-loader` on first install. Future upgrades hot-deploy directly into `<userData>/aionui-plugins/` without repacking `app.asar`.

---

## Features

- **Auto-Sized Per-Provider View & Smooth Carousel** — Every enabled provider renders all of its models cleanly on one unclipped page with smooth horizontal tab transitions and drag-and-drop tab reordering.
- **Today-Reset Highlight & Uniform `4px` Bars** — Natural-green progress bars with calm-teal Today-Reset pills, tabular numeric alignment, and a compact bottom-left status indicator + hover summary card (tracks the primary `Gemini Models` pool for Antigravity while keeping all model pools in the hover card and expanded panel).
- **Live Route Auto-Follow & Event-Driven Refresh** — Automatically mirrors the provider of your active `/conversation/:id` in the sidebar pill refreshes quota right after agent turns finish, and synchronizes sidebar language in real time with AionUI across all 13 built-in languages.
- **Built-In Official Reset Radar & One-Shot Alerts (v1.2.0)** — Aggregates official reset announcements across **Codex Resets · RESET / RADAR · LimitReset** inside a dedicated News tab with a single-line filter bar, a **More ▾** dropdown for untracked products, and customizable source switches in settings. New upcoming or today-landed resets surface as a subtle indigo/teal one-shot sidebar button signal (clears permanently on open), a compact tooltip footer row, and deduplicated 13-language desktop notifications (all configurable).
- **Resilient & Extensible** — Safely invokes Windows `.cmd`/`.bat` shims on Node 22+, applies exponential backoff on upstream errors, supports collapsed sidebar mode, and exposes `window.__aionQuotaRegisterTab` for optional external tabs.

---

## Supported Providers

| Provider | Verification Status | Data Source |
|---|---|---|
| **Antigravity** | Verified (Windows 11) | Local `agy` CLI |
| **OpenAI Codex** | Verified (Windows 11) | Local `codex` app-server JSON-RPC |
| **Claude Code (OAuth)** | Experimental (Beta) | Local OAuth usage endpoint |
| **OpenRouter / DeepSeek / SiliconFlow / Moonshot** | Experimental (Beta) | Configured AionUI API key (main-process only) |

By default, only providers actually detected on your machine are enabled. Toggle providers or drag to reorder tabs anytime via the gear button or Unified Plugin Settings.

> [!IMPORTANT]
> **Security & Privacy**: API keys configured inside AionUI are read strictly inside Electron's main process and are never exposed to the renderer or written to logs. Every IPC channel validates `senderFrame` origin.

---

## Quick Start

### Option A · Let Your AI Agent Install It (Fastest)
Paste this repository URL into **AionUI**, **Antigravity**, **Codex CLI**, or **Claude Code** and send:
> *"Install `https://github.com/bongoduck/aionui-quota-sidebar` on this machine: clone it into a local folder, verify Node.js >= 20, inspect `src/deploy.mjs`, run `node src/deploy.mjs apply` (passing `--asar` if AionUI is in a custom path), and report the `status` output."*

### Option B · Manual 3-Step Install

#### Step 1 · Prerequisites
- **[AionUi](https://github.com/iOfficeAI/AionUi)** desktop app installed.
- **Node.js `>= 20`** available in PATH (verify with `node -v`). No `npm install` required.

#### Step 2 · Get the Repository
```bash
git clone https://github.com/bongoduck/aionui-quota-sidebar.git
cd aionui-quota-sidebar
```
*(Or download and extract the ZIP from **Releases** / **Code → Download ZIP**.)*

#### Step 3 · Install & Restart AionUI
- **Windows (1-Click)**: Double-click `scripts/APPLY.cmd` to install/upgrade and restart AionUI; double-click `scripts/UNINSTALL.cmd` to remove only this plugin.
- **Cross-Platform CLI (Windows / macOS / Linux)**:
```bash
node src/deploy.mjs apply
node src/deploy.mjs status
node src/deploy.mjs uninstall
```

---

## Platform Support

| Platform | Status | Notes |
|---|---|---|
| **Windows 11 (x64)** | Verified | Auto-detects standard & portable installs; includes UAC / write-permission check |
| **macOS** | Experimental | Includes ad-hoc `codesign` when bootstrapping the loader |
| **Linux** | Experimental | Supports standard `/opt/AionUi` and `--asar` override |

---

## FAQ & Troubleshooting

<details>
<summary><strong>Custom <code>app.asar</code> or Portable <code>userData</code> Paths</strong></summary>

```bash
node src/deploy.mjs apply --asar "/path/to/AionUi/resources/app.asar"
node src/deploy.mjs apply --user-data "/path/to/userData" --no-relaunch
```

</details>

<details>
<summary><strong>Why Isn't My Provider Showing Up?</strong></summary>

Auto-detection enables only providers with active local CLIs (`agy`, `codex`) or configured API keys inside AionUI. Click the **gear icon** inside the Quota popup to inspect detection status and manually toggle or drag-reorder any provider.

</details>

<details>
<summary><strong>After Updating AionUI, the Sidebar Disappeared</strong></summary>

Updating AionUI replaces `app.asar`. Run `scripts/APPLY.cmd` (or `node src/deploy.mjs apply`) once to reattach the loader — your enabled providers, custom order, and settings remain intact.

</details>

---

## Companion Ecosystem

| Repository | Role | Highlights |
|---|---|---|
| [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) | Core Runtime | Sandbox-safe hot loader + Workspace Tree UX, Safe Delete Guard, In-Chat `/` Commands |
| **`aionui-quota-sidebar`** *(this repo)* | Quota Monitor | Real-time multi-provider AI quota sidebar, auto-sized layout, Today-Reset highlight, drag reorder, 13 languages |
| [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control) | Mission Control | Native full-canvas hub: local Ollama GPU manager, streaming workbench, active chats & tasks, 1-click CLI updater, plugin & safe-delete manager, 13 languages + RTL |

---

## License

Licensed under the [Apache License 2.0 (Apache-2.0)](LICENSE).
