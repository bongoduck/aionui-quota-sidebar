<div align="center">

# AionUI Quota Sidebar

**专为 [AionUi](https://github.com/iOfficeAI/AionUi) 打造的实时多供应商 AI 额度与余额侧边栏插件**

<p>
  <a href="https://github.com/bongoduck/aionui-quota-sidebar/tags"><img src="https://img.shields.io/github/v/tag/bongoduck/aionui-quota-sidebar?label=version&style=flat-square&color=2f6f62" alt="Version"></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square" alt="License: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/node-%3E%3D20-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js >= 20">
  <img src="https://img.shields.io/badge/dependencies-0-2f9e6f?style=flat-square" alt="Zero Dependencies">
  <img src="https://img.shields.io/badge/i18n-13%20languages-3f4a59?style=flat-square" alt="13 Languages">
</p>

<p>
  <a href="../README.md">English</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <strong>简体中文</strong> ·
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

基于 [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) 热加载架构 — 零外部依赖、**13 种内置语言**、**内置官方重置雷达**、**事件驱动自动刷新**与 **0 ms 秒开浮窗**。

> [!TIP]
> **无需提前手动安装底座**：首次运行 `APPLY.cmd`（或 `node src/deploy.mjs apply`）会自动引导安装 `aionui-plugin-loader`；后续升级直接热部署至 `<userData>/aionui-plugins/`，不再重打包 `app.asar`。

---

## 核心特性

- **单供应商自适应完整视图与平滑滑页** — 每个已启用供应商完整展示所有模型与额度条目，支持平滑横向切换与拖拽排序。
- **今日重置高亮与 4px 统一进度条** — 自然绿进度条搭配青绿今日重置标签、等宽数字对齐，以及紧凑左下角状态点 + 悬停摘要卡（Antigravity 摘要默认追踪 `Gemini Models` 主池，悬停卡与展开面板保留全部模型池）。
- **实时跟随对话与事件触发刷新** — 自动跟随当前 `/conversation/:id` 对应的供应商，任务完成后即时刷新额度，并与 AionUI 13 种内置语言实时同步侧边栏语言。
- **内置官方重置雷达与一次性提醒（v1.2.0）** — 聚合 **Codex Resets · RESET / RADAR · LimitReset** 三源官方重置公告，提供单行筛选栏、“更多 ▾”下拉菜单与设置中的“消息追踪范围”开关。检测到新预告或今日重置时，在左下角按钮显示克制的冷靛蓝／青绿一次性信号（点开即消，已读不重报）、Tooltip 底部精简摘要与 13 语系去重桌面通知（均可配置）。
- **稳健调用与扩展插槽** — 安全执行 Windows Node 22+ `.cmd`/`.bat` 代理、上游失败指数退避、支持折叠侧边栏模式，并提供 `window.__aionQuotaRegisterTab` 扩展插槽。

---

## 支持供应商

| 供应商 | 验证状态 | 数据来源 |
|---|---|---|
| **Antigravity** | 已验证（Windows 11） | 本地 `agy` CLI |
| **OpenAI Codex** | 已验证（Windows 11） | 本地 `codex` app-server JSON-RPC |
| **Claude Code (OAuth)** | 实验性（Beta） | 本地 OAuth 用量端点 |
| **OpenRouter / DeepSeek / SiliconFlow / Moonshot** | 实验性（Beta） | AionUI 已配置 API Key（仅主进程读取） |

默认仅启用本机实际检测到的供应商；随时可通过浮窗齿轮按钮或统一插件设置开关并拖拽排序。

> [!IMPORTANT]
> **安全与隐私**：AionUI 中配置的 API Key 严格仅在 Electron 主进程读取，绝不发送至前端渲染器或写入日志；所有 IPC 通道均校验 `senderFrame` 来源。

---

## 三步快速安装

### 方式 A · 直接交给 AI 代理安装（最快）
直接把本仓库 GitHub 链接发给 **AionUI**、**Antigravity**、**Codex CLI** 或 **Claude Code**，并发送：
> 请帮我安装 https://github.com/bongoduck/aionui-quota-sidebar：clone 到本地目录、确认 Node.js >= 20、检查安装脚本后执行 `node src/deploy.mjs apply`（如 AionUI 在自定义路径请附带 `--asar`），并汇报 status 结果。

### 方式 B · 手动三步安装

#### 步骤 1 · 前置要求
- 已安装 **[AionUi](https://github.com/iOfficeAI/AionUi)** 桌面应用。
- 系统 PATH 中已安装 **Node.js `>= 20`**（可通过 `node -v` 确认），**无需 `npm install`**。

#### 步骤 2 · 获取项目
```bash
git clone https://github.com/bongoduck/aionui-quota-sidebar.git
cd aionui-quota-sidebar
```
*（或直接从 **Releases** / **Code → Download ZIP** 下载并解压。）*

#### 步骤 3 · 安装并重启 AionUI
- **Windows 一键安装**：双击 `scripts/APPLY.cmd` 一键安装/升级并重启 AionUI；卸载本插件请双击 `scripts/UNINSTALL.cmd`。
- **跨平台命令行（Windows / macOS / Linux）**：
```bash
node src/deploy.mjs apply
node src/deploy.mjs status
node src/deploy.mjs uninstall
```

---

## 支持平台

| 平台 | 状态 | 说明 |
|---|---|---|
| **Windows 11 (x64)** | 已实机验证 | 支持标准版与便携版 AionUI 2.2.2，内置写入权限检测 |
| **macOS** | 实验性支持 | 修补 `app.asar` 后自动执行 ad-hoc `codesign` |
| **Linux** | 实验性支持 | 自动检测 `/opt/AionUi` 并支持 `--asar` 自定义路径 |

---

## 常见问题与进阶配置

<details>
<summary><strong>自定义 `app.asar` 或便携版 `userData` 路径</strong></summary>

```bash
node src/deploy.mjs apply --asar "/path/to/AionUi/resources/app.asar"
node src/deploy.mjs apply --user-data "/path/to/userData" --no-relaunch
```

</details>

<details>
<summary><strong>为什么某个供应商没有显示？</strong></summary>

插件默认仅启用本机检测到的 CLI（`agy`、`codex`）或已在 AionUI 配置密钥的供应商。点击浮窗右上角**齿轮图标**可查看检测状态并手动开启或拖拽排序。

</details>

<details>
<summary><strong>AionUI 更新后侧边栏消失怎么办？</strong></summary>

更新 AionUI 会替换 `app.asar`。重新运行一次 `scripts/APPLY.cmd`（或 `node src/deploy.mjs apply`）即可恢复，原有配置与排序完整保留。

</details>

---

## 同系列开源生态

| 仓库 | 定位 | 亮点 |
|---|---|---|
| [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) | 核心底座 | 兼容 `sandbox: true` 热加载底座 + 文件树增强、安全删除保护、对话内 `/` 斜杠命令 |
| **`aionui-quota-sidebar`** *(当前仓库)* | 额度监控 | 实时多供应商 AI 额度侧边栏、单页自适应高度、今日重置高亮、拖拽排序、13 种语言 |
| [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control) | 主控中心 | 原生全画布主控页：本地 Ollama GPU 管理、流式工作台、活跃对话与任务、一键更新、插件与安全删除管理、13 种语言 + RTL |

---

## 许可证

本项目基于 [Apache License 2.0 (Apache-2.0)](../LICENSE) 开源许可。
