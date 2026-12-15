# AionUI Quota Sidebar — Monitor de cuotas y saldo de IA

[English](../README.md) | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja-JP.md) | [한국어](README.ko-KR.md) | [Русский](README.ru-RU.md) | [Deutsch](README.de-DE.md) | **Español**

Plugin ligero de cuotas y saldo multi-proveedor para AionUI (Antigravity, Codex, Claude Code, OpenRouter, DeepSeek, SiliconFlow, Moonshot). Muestra por defecto solo los proveedores conectados, se actualiza tras ejecutar tareas y abre en 0 ms (13 idiomas).

![AionUI Quota Sidebar Preview](assets/preview.svg)

- Detección automática de proveedores conectados y selector personalizado
- Actualización basada en eventos al completar tareas
- Apertura instantánea en 0 ms sin esperas
- Compatible con los 13 idiomas oficiales de AionUI
- Instalación por bloques aislados compatible con otros plugins

## Instalación rápida (Node.js >= 20, sin npm install)

- Windows (1 clic): haz doble clic en `scripts/APPLY.cmd` (cierra, aplica el parche y reinicia AionUI). Desinstalar: `scripts/UNINSTALL.cmd`.
- CLI multiplataforma (Windows / macOS / Linux):
```bash
node src/deploy.mjs apply
node src/deploy.mjs uninstall
```

## Otros plugins compatibles para AionUI

- [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader)
- [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control)

## Licencia MIT

[MIT](../LICENSE)
