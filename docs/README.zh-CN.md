# AionUI 多供应商侧边栏额度监控插件

[English](../README.md) | [繁體中文](README.zh-TW.md) | **简体中文** | [日本語](README.ja-JP.md) | [한국어](README.ko-KR.md) | [Русский](README.ru-RU.md) | [Deutsch](README.de-DE.md) | [Español](README.es-ES.md)

专为 AionUI 打造的实时多供应商 AI 额度与余额监控插件，支持 Antigravity、OpenAI Codex、Claude Code、OpenRouter、DeepSeek、SiliconFlow、Moonshot。默认仅显示已连接供应商，任务执行后自动刷新，点击面板 0ms 秒开，内置 13 种语言。

- 多供应商自动检测与自由勾选（界面清爽不杂乱）
- 事件驱动刷新：执行 AI 任务后自动更新剩余额度
- 0ms 即时打开面板，告别 3–4 秒等待
- 支持 AionUI 全部 13 种官方语言与原生对齐样式
- 独立标记区块安装，可与其他 AionUI 插件无冲突共存

## 快速安装（需 Node.js >= 20，免 npm install）

- Windows 一键安装：双击 `scripts/APPLY.cmd`（自动关闭 AionUI、秒速应用并重启）；卸载请双击 `scripts/UNINSTALL.cmd`。
- 跨平台命令（Windows / macOS / Linux）：
```bash
node src/deploy.mjs apply
node src/deploy.mjs uninstall
```

## 同系列可混装插件（零冲突）

- [`aionui-mission-control`](../../aionui-mission-control)
- [`aionui-workspace-tree-ux`](../../aionui-workspace-tree-ux)
- [`aionui-safe-delete-hook`](../../aionui-safe-delete-hook)

## MIT 协议

[MIT](../LICENSE)
