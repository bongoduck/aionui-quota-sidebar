<div align="center">

# AionUI Quota Sidebar

**[AionUi](https://github.com/iOfficeAI/AionUi) 向けマルチプロバイダ AI クォータ＆残高サイドバー**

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
  <a href="README.zh-CN.md">简体中文</a> ·
  <strong>日本語</strong> ·
  <a href="README.ko-KR.md">한국어</a> ·
  <a href="README.ru-RU.md">Русский</a> ·
  <a href="README.de-DE.md">Deutsch</a> ·
  <a href="README.es-ES.md">Español</a>
</p>

<br>

<img src="assets/preview.svg" alt="AionUI Quota Sidebar" width="900">

</div>

<br>

[`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) によるホットロード対応 — ゼロ依存、**13 言語内蔵**、**タスク完了連動リフレッシュ**、**0 ms 即時ポップアップ**。

> [!TIP]
> **ローダーの事前導入は不要**：初回 `APPLY.cmd` 実行時に `aionui-plugin-loader` を自動セットアップし、以後は `app.asar` を再パックせず更新できます。

---

## 主な機能

- **プロバイダ別自動高さ調整＆スムーズ切替** — 有効なプロバイダの全モデルを見切れなく表示し、横スライド切替とドラッグ並び替えに対応。
- **当日リセット強調＆統一 `4px` バー** — 見やすいグリーンバー、当日リセットバッジ、等幅数値表示、左下コンパクト状態ドット＋ホバーカード（Antigravity の要約は主要な `Gemini Models` プールを追跡し、ホバーと展開パネルには全プールを表示）。
- **アクティブ会話追従＆自動更新** — 開いている `/conversation/:id` に合わせて左下要約を連動し、タスク終了時にクォータを更新し、AionUI の 13 言語設定とリアルタイム同期。
- **内蔵公式リセットレーダー＆ワンショット通知（v1.2.0）** — **Codex Resets · RESET / RADAR · LimitReset** の公式リセット告知を専用タブに統合し、1 行フィルター、「その他 ▾」メニュー、設定内の追跡対象切替に対応。予告・当日リセット検出時は左下に控えめなインディゴ／ティールの 1 回限り表示（開くと解除、既読後は再通知なし）、ツールチップ下部の要約、13 言語の重複排除デスクトップ通知を提供（すべて設定で切替可）。
- **高信頼実行＆拡張スロット** — Windows Node 22+ `.cmd`/`.bat` 安全起動、指数バックオフ、折りたたみモード、`window.__aionQuotaRegisterTab` に対応。

---

## 対応プロバイダ

| プロバイダ | 検証状況 | データソース |
|---|---|---|
| **Antigravity** | 検証済み（Windows 11） | ローカル `agy` CLI |
| **OpenAI Codex** | 検証済み（Windows 11） | ローカル `codex` app-server JSON-RPC |
| **Claude Code (OAuth)** | 実験的（Beta） | ローカル OAuth 使用量エンドポイント |
| **OpenRouter / DeepSeek / SiliconFlow / Moonshot** | 実験的（Beta） | AionUI 設定済み API キー（メインプロセス限定） |

初期状態ではマシン上で検出されたプロバイダのみ有効化されます。歯車アイコンからいつでも切替・並び替え可能です。

> [!IMPORTANT]
> **セキュリティ＆プライバシー**：API キーは Electron メインプロセス内でのみ読み取り、レンダラーやログへ送信しません。全 IPC で `senderFrame` を検証します。

---

## 3ステップ クイックスタート

### 方法 A · AI エージェントに任せて自動インストール（最速）
このリポジトリの URL を **AionUI** / **Antigravity** / **Codex CLI** / **Claude Code** に貼り付けて次を送信してください：
> https://github.com/bongoduck/aionui-quota-sidebar をこのマシンにインストールしてください。ローカルに clone し、Node.js >= 20 を確認、スクリプトを確認後に `node src/deploy.mjs apply` を実行し（カスタム配置なら `--asar` を指定）、status 結果を報告してください。

### 方法 B · 手動 3 ステップ導入

#### ステップ 1 · 前提条件
- **[AionUi](https://github.com/iOfficeAI/AionUi)** デスクトップアプリがインストール済みであること。
- **Node.js `>= 20`** が PATH にあること（`node -v` で確認）。`npm install` 不要。

#### ステップ 2 · リポジトリ取得
```bash
git clone https://github.com/bongoduck/aionui-quota-sidebar.git
cd aionui-quota-sidebar
```
*（または **Releases** / **Code → Download ZIP** から ZIP を展開してください。）*

#### ステップ 3 · インストール＆AionUI 再起動
- **Windows（ワンクリック）**：`scripts/APPLY.cmd` をダブルクリックで導入／更新、`scripts/UNINSTALL.cmd` で本プラグインのみ cleanly に削除できます。
- **クロスプラットフォーム CLI（Windows / macOS / Linux）**：
```bash
node src/deploy.mjs apply
node src/deploy.mjs status
node src/deploy.mjs uninstall
```

---

## 対応プラットフォーム

| プラットフォーム | ステータス | 備考 |
|---|---|---|
| **Windows 11 (x64)** | 検証済み | 標準／ポータブル版 AionUI 2.2.2 で動作確認済み（書き込み権限チェック付） |
| **macOS** | 実験的サポート | `app.asar` 更新後に ad-hoc `codesign` を自動実行 |
| **Linux** | 実験的サポート | `/opt/AionUi` 自動検出および `--asar` 指定に対応 |

---

## FAQ・トラブルシューティング

<details>
<summary><strong>カスタム `app.asar` / ポータブル `userData` 指定</strong></summary>

```bash
node src/deploy.mjs apply --asar "/path/to/AionUi/resources/app.asar"
node src/deploy.mjs apply --user-data "/path/to/userData" --no-relaunch
```

</details>

<details>
<summary><strong>プロバイダが表示されない場合</strong></summary>

自動検出は有効なローカル CLI（`agy`、`codex`）または設定済み API キーのみ有効にします。ポップアップ右上の**歯車ボタン**から手動で切り替えられます。

</details>

<details>
<summary><strong>AionUI 更新後に消えた場合</strong></summary>

`scripts/APPLY.cmd` を 1 回再実行すれば設定・並び順を保持したまま復元できます。

</details>

---

## コンパニオン・エコシステム

| リポジトリ | 役割 | 主な機能 |
|---|---|---|
| [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) | コア基盤 | `sandbox: true` 対応ホットローダー＋ツリー UX・安全削除・`/` スラッシュコマンド |
| **`aionui-quota-sidebar`** *(本リポジトリ)* | クォータ監視 | マルチプロバイダ AI クォータサイドバー、自動高さ調整、当日リセット強調、ドラッグ並び替え、13 言語 |
| [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control) | ミッションコントロール | ネイティブ統合ハブ：ローカル Ollama GPU 管理、ストリーミング作業台、会話＆タスク、ワンクリック更新、プラグイン＆安全削除管理、13 言語＋RTL |

---

## ライセンス

[Apache License 2.0 (Apache-2.0)](../LICENSE) の下でライセンスされています。
