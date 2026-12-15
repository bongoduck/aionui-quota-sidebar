# AionUI 多供应商侧边栏额度监控插件

[English](../README.md) | [繁體中文](README.zh-TW.md) | **简体中文** | [日本語](README.ja-JP.md) | [한국어](README.ko-KR.md) | [Русский](README.ru-RU.md) | [Deutsch](README.de-DE.md) | [Español](README.es-ES.md)

专为 [AionUi](https://github.com/iOfficeAI/AionUi) 打造的实时多供应商 AI 额度与余额侧边栏插件（基于 [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) 热加载架构），支持 Antigravity、OpenAI Codex、Claude Code、OpenRouter、DeepSeek、SiliconFlow 与 Moonshot，内置 **13 种语言**与 **0ms 瞬时展开**。

![AionUI Quota Sidebar 预览](assets/preview.svg)

## 核心特性

- **按供应商自适应完整展示**：每个供应商按实际模型数量自动撑开完整高度，配合平滑横向切页与 6 点手柄拖拽排序。
- **今日重置高亮与 4px 统一进度条**：清晰突出今日即将刷新的窗口及倒计时，左下角精简状态指示＋悬停预览卡片。
- **自动跟随会话与事件驱动刷新**：按当前聊天路由自动匹配左下角供应商摘要，任务执行后自动刷新额度。
- **热加载免重包**：首次安装自动初始化 `aionui-plugin-loader`，后续升级无需重包 `app.asar`；API 密钥仅限主进程读取。

## 快速安装（Node.js >= 20，无需 `npm install`）

- Windows：双击 `scripts/APPLY.cmd` 安装，双击 `scripts/UNINSTALL.cmd` 卸载。
- 跨平台命令行：
```bash
node src/deploy.mjs apply
node src/deploy.mjs status
node src/deploy.mjs uninstall
```

## 同系列仓库

- [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) — 热加载插件底座＋三大核心体验模块（文件树、安全删除、对话内斜杠命令）
- [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control) — 原生主控中心（本地 Ollama、流式工作台、活跃会话与任务、一键更新中心、扩展库）

## 开源协议

[MIT](../LICENSE)
