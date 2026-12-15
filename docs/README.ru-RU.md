# AionUI Quota Sidebar — мониторинг лимитов и баланса ИИ

[English](../README.md) | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja-JP.md) | [한국어](README.ko-KR.md) | **Русский** | [Deutsch](README.de-DE.md) | [Español](README.es-ES.md)

Лёгкий плагин для AionUI для отслеживания квот и баланса Antigravity, OpenAI Codex, Claude Code, OpenRouter, DeepSeek, SiliconFlow и Moonshot. По умолчанию показывает только подключённые провайдеры, обновляется сразу после выполнения задач и открывается мгновенно за 0 мс (13 языков).

![AionUI Quota Sidebar Preview](assets/preview.svg)

- Автоопределение подключённых провайдеров + удобный выбор галочками
- Событийное обновление сразу после выполнения задач в чате
- Мгновенное открытие панели (0 мс) без ожидания 3–4 секунды
- Полная поддержка всех 13 официальных языков AionUI
- Независимая установка с маркерами — полная совместимость с другими плагинами

## Быстрая установка (Node.js >= 20, без npm install)

- Windows (1 клик): запустите `scripts/APPLY.cmd` (автозакрытие, патч и перезапуск AionUI). Удаление: `scripts/UNINSTALL.cmd`.
- Кроссплатформенный CLI (Windows / macOS / Linux):
```bash
node src/deploy.mjs apply
node src/deploy.mjs uninstall
```

## Другие совместимые плагины AionUI

- [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader)
- [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control)

## Лицензия MIT

[MIT](../LICENSE)
