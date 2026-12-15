# AionUI Quota Sidebar

English | [繁體中文](docs/README.zh-TW.md) | [简体中文](docs/README.zh-CN.md) | [日本語](docs/README.ja-JP.md) | [한국어](docs/README.ko-KR.md) | [Русский](docs/README.ru-RU.md) | [Deutsch](docs/README.de-DE.md) | [Español](docs/README.es-ES.md)

A hot-loadable, real-time multi-provider AI quota & balance sidebar plugin for [AionUi](https://github.com/iOfficeAI/AionUi) — powered by [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader), zero external dependencies, **13 built-in languages**, **event-driven task refresh**, and **instant 0 ms popup open**.

![AionUI Quota Sidebar Preview](docs/assets/preview.svg)

## Features

- **Auto-Sized Per-Provider View & Smooth Carousel**: Each enabled provider renders all its models in full on one unclipped page (automatically sized to that provider's models), while optional external tabs stay at a steady fixed height (`368px`) with smooth horizontal transitions and drag-and-drop tab reordering.
- **Today-Reset Highlight & Uniform `4px` Bars**: Clean uniform `4px` natural-green progress bars with calm-teal Today-Reset pills and a minimal bottom-left status indicator + hover summary card.
- **Hot-Loadable & Extensible**: Installs into `<userData>/aionui-plugins/aionui-quota-sidebar/`, exposes a generic `window.__aionQuotaRegisterTab` slot for optional external tabs, and never repacks `app.asar` on upgrades.
- **Live Route Auto-Follow & Resilient CLI Spawning**: Tracks active `/conversation/:id` routes for the bottom-left summary, safely runs `.cmd`/`.bat` shims on Windows Node 22+, and applies exponential backoff on upstream errors.

## Supported Providers

| Provider | Verification Status | Data Source |
|---|---|---|
| **Antigravity** | Verified (Windows 11) | Local `agy` CLI |
| **OpenAI Codex** | Verified (Windows 11) | Local `codex` app-server JSON-RPC |
| **Claude Code (OAuth)** | Experimental (Beta) | Local OAuth usage endpoint |
| **OpenRouter / DeepSeek / SiliconFlow / Moonshot** | Experimental (Beta) | Configured AionUI API key (main-process only) |

Automatically detects and enables **only the providers actually connected on your machine** by default; toggle providers anytime from the gear button or Unified Plugin Settings.

## Platform Support

| Platform | Status | Notes |
|---|---|---|
| **Windows 11 (x64)** | Verified | Auto-detects standard & portable installs; UAC permission check included |
| **macOS** | Experimental | Includes ad-hoc `codesign` step; community feedback welcome |
| **Linux** | Experimental | Supports standard `/opt/AionUi` and `--asar` path override |

## Quick Install (Node.js >= 20, No `npm install`)

### Windows (1-Click)
- Double-click `scripts/APPLY.cmd` (auto-bootstraps `aionui-plugin-loader` once if needed, copies plugin into `<userData>/aionui-plugins/`, and restarts AionUI).
- Double-click `scripts/UNINSTALL.cmd` to cleanly remove only this plugin.

### Cross-Platform CLI
```bash
node src/deploy.mjs apply
node src/deploy.mjs apply --asar "/path/to/AionUi/resources/app.asar"
node src/deploy.mjs status
node src/deploy.mjs uninstall
```

## Security & Privacy

- API keys configured inside AionUI are read strictly inside Electron's main process and are never sent to the renderer or logged.
- Every IPC handler validates `senderFrame` origin.

## Companion Repositories

- [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) — Hot-loading plugin runtime + three built-in core UX modules (Workspace Tree UX, Safe Delete Guard, In-Chat Slash Commands).
- [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control) — Native Mission Control (Ollama GPU manager, streaming workbench, active conversations & tasks, one-click update center, unified plugin settings, and extension hub).

## License

[MIT](LICENSE)
