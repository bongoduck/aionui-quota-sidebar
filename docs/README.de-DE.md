# AionUI Quota Sidebar — KI-Kontingent- & Guthaben-Monitor

[English](../README.md) | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja-JP.md) | [한국어](README.ko-KR.md) | [Русский](README.ru-RU.md) | **Deutsch** | [Español](README.es-ES.md)

Leichtgewichtiges Multi-Provider-Kontingent-Plugin für AionUI (Antigravity, Codex, Claude Code, OpenRouter, DeepSeek, SiliconFlow, Moonshot). Zeigt standardmäßig nur verbundene Anbieter, aktualisiert direkt nach Aufgaben und öffnet in 0 ms (13 Sprachen).

![AionUI Quota Sidebar Preview](assets/preview.svg)

- Automatische Erkennung verbundener Anbieter mit freier Auswahl
- Ereignisgesteuertes Update direkt nach Chat-Aufgaben
- Sofortiges Öffnen in 0 ms ohne Wartezeit
- Unterstützt alle 13 offiziellen AionUI-Sprachen
- Marker-basierte Installation ohne Konflikte mit anderen Plugins

## Schnellinstallation (Node.js >= 20, kein npm install)

- Windows (1-Klick): `scripts/APPLY.cmd` doppelklicken (schließt, patcht und startet AionUI automatisch neu). Deinstallation: `scripts/UNINSTALL.cmd`.
- Plattformübergreifende CLI (Windows / macOS / Linux):
```bash
node src/deploy.mjs apply
node src/deploy.mjs uninstall
```

## Weitere kompatible AionUI-Plugins

- [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader)
- [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control)

## MIT-Lizenz

[MIT](../LICENSE)
