# AionUI マルチプロバイダ クォータ・残高サイドバープラグイン

[English](../README.md) | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md) | **日本語** | [한국어](README.ko-KR.md) | [Русский](README.ru-RU.md) | [Deutsch](README.de-DE.md) | [Español](README.es-ES.md)

AionUI 向けの軽量リアルタイム AI クォータ・残高モニター。Antigravity、Codex、Claude Code、OpenRouter、DeepSeek、SiliconFlow、Moonshot に対応。接続済みプロバイダのみ自動表示し、タスク実行直後に自動更新、ポップアップは 0ms 即時表示（13 言語対応）。

![AionUI Quota Sidebar Preview](assets/preview.svg)

- 接続済みプロバイダを自動検出・歯車メニューで自由に表示切替
- タスク実行トリガーで自動更新し、常に最新の残量を維持
- キャッシュ即時表示（0ms）で待ち時間ゼロ
- AionUI 公式 13 言語すべてに対応
- 独立マーカー方式で他のプラグインと競合せず併用可能

## クイックインストール（Node.js >= 20、npm install 不要）

- Windows ワンクリック導入：`scripts/APPLY.cmd` をダブルクリック（AionUI 自動終了・適用・再起動）。削除は `scripts/UNINSTALL.cmd`。
- クロスプラットフォーム CLI（Windows / macOS / Linux）：
```bash
node src/deploy.mjs apply
node src/deploy.mjs uninstall
```

## 関連 AionUI プラグイン（併用可能）

- [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader)
- [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control)

## MIT ライセンス

[MIT](../LICENSE)
