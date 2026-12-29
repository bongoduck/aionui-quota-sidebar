<div align="center">

# AionUI Quota Sidebar

**Echtzeit-Multi-Provider-KI-Kontingent- & Guthaben-Seitenleiste für [AionUi](https://github.com/iOfficeAI/AionUi)**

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
  <a href="README.ja-JP.md">日本語</a> ·
  <a href="README.ko-KR.md">한국어</a> ·
  <a href="README.ru-RU.md">Русский</a> ·
  <strong>Deutsch</strong> ·
  <a href="README.es-ES.md">Español</a>
</p>

<br>

<img src="assets/preview.svg" alt="AionUI Quota Sidebar" width="900">

</div>

<br>

Basiert auf [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) — null Abhängigkeiten, **13 Sprachen**, **integriertes Reset-Radar**, **ereignisgesteuerte Aktualisierung** und **0-ms-Popup**.

> [!TIP]
> **Keine separate Loader-Installation nötig**: `APPLY.cmd` richtet `aionui-plugin-loader` beim ersten Lauf automatisch mit ein.

---

## Funktionen

- **Automatische Höhe & sanftes Karussell** — Alle Modelle eines Anbieters vollständig sichtbar, mit horizontalem Wechsel und Drag-and-Drop-Sortierung.
- **Heute-Reset-Highlight & einheitliche `4px`-Balken** — Klare Statusbalken, tabellarische Zahlen und kompakter Statuspunkt links unten (verfolgt für Antigravity den primären `Gemini Models`-Pool; Hover-Karte und erweitertes Panel zeigen alle Modell-Pools).
- **Live-Route-Verfolgung** — Spiegelt automatisch den Anbieter des aktiven `/conversation/:id`-Chats aktualisiert nach jeder Aufgabe und synchronisiert die Seitenleisten-Sprache in Echtzeit mit allen 13 AionUI-Sprachen.
- **Integriertes offizielles Reset-Radar & Einmal-Hinweise (v1.2.0)** — Bündelt Meldungen von **Codex Resets · RESET / RADAR · LimitReset** in einem eigenen News-Tab mit einzeiligem Filter, **Mehr ▾**-Menü und konfigurierbarer Quellenauswahl. Neue Ankündigungen oder heutige Resets zeigen einen dezenten Indigo-/Petrol-Hinweis auf der Schaltfläche (verschwindet beim Öffnen, keine Wiederholung), eine kompakte Tooltip-Zeile sowie deduplizierte Benachrichtigungen in 13 Sprachen.
- **Robust & erweiterbar** — Sicherer `.cmd`/`.bat`-Start unter Windows Node 22+, exponentielles Backoff, eingeklappter Modus und `window.__aionQuotaRegisterTab`.

---

## Unterstützte Anbieter

| Anbieter | Status | Datenquelle |
|---|---|---|
| **Antigravity** | Verifiziert (Windows 11) | Lokale `agy` CLI |
| **OpenAI Codex** | Verifiziert (Windows 11) | Lokaler `codex` app-server JSON-RPC |
| **Claude Code (OAuth)** | Experimentell (Beta) | Lokaler OAuth-Nutzungsendpunkt |
| **OpenRouter / DeepSeek / SiliconFlow / Moonshot** | Experimentell (Beta) | AionUI API-Key (nur Main-Prozess) |

Standardmäßig werden nur lokal erkannte Anbieter aktiviert; über das Zahnrad-Symbol jederzeit umschalt- und sortierbar.

> [!IMPORTANT]
> **Sicherheit & Datenschutz**: API-Keys bleiben strikt im Electron-Main-Prozess und gelangen nie in Renderer oder Logs. Jede IPC prüft `senderFrame`.

---

## Schnellstart in 3 Schritten

### Option A · Installation durch deinen AI-Agenten (am schnellsten)
Gib diese GitHub-URL einfach an **AionUI**, **Antigravity**, **Codex CLI** oder **Claude Code** weiter und sende:
> Installiere https://github.com/bongoduck/aionui-quota-sidebar auf diesem Rechner: lokal klonen, Node.js >= 20 prüfen, Installationsskript ansehen, `node src/deploy.mjs apply` ausführen (bei benutzerdefiniertem Pfad mit `--asar`) und die status-Ausgabe melden.

### Option B · Manuelle Installation in 3 Schritten

#### Schritt 1 · Voraussetzungen
- Installierte **[AionUi](https://github.com/iOfficeAI/AionUi)** Desktop-App.
- **Node.js `>= 20`** im PATH (`node -v` prüfen). Kein `npm install` nötig.

#### Schritt 2 · Repository laden
```bash
git clone https://github.com/bongoduck/aionui-quota-sidebar.git
cd aionui-quota-sidebar
```
*(Oder ZIP unter **Releases** / **Code → Download ZIP** herunterladen und entpacken.)*

#### Schritt 3 · Installieren & AionUI neu starten
- **Windows (1-Klick)**: Doppelklick auf `scripts/APPLY.cmd` zum Installieren/Aktualisieren; `scripts/UNINSTALL.cmd` entfernt nur dieses Plugin.
- **Plattformübergreifende CLI (Windows / macOS / Linux)**: 
```bash
node src/deploy.mjs apply
node src/deploy.mjs status
node src/deploy.mjs uninstall
```

---

## Plattform-Unterstützung

| Plattform | Status | Hinweise |
|---|---|---|
| **Windows 11 (x64)** | Verifiziert | Getestet mit AionUI 2.2.2 (Standard & Portable inkl. Schreibrecht-Prüfung) |
| **macOS** | Experimentell | Enthält automatisches ad-hoc `codesign` nach dem `app.asar`-Patch |
| **Linux** | Experimentell | Erkennt `/opt/AionUi` automatisch und unterstützt `--asar` |

---

## FAQ & Fehlerbehebung

<details>
<summary><strong>Eigener `app.asar`- oder `userData`-Pfad</strong></summary>

```bash
node src/deploy.mjs apply --asar "/path/to/AionUi/resources/app.asar"
node src/deploy.mjs apply --user-data "/path/to/userData" --no-relaunch
```

</details>

<details>
<summary><strong>Warum fehlt mein Anbieter?</strong></summary>

Die Auto-Erkennung aktiviert nur erkannte CLIs (`agy`, `codex`) oder in AionUI hinterlegte API-Keys. Über das **Zahnrad** lässt sich jeder Anbieter manuell schalten.

</details>

<details>
<summary><strong>Seitenleiste nach AionUI-Update verschwunden</strong></summary>

`scripts/APPLY.cmd` einmal erneut starten — alle Einstellungen und Reihenfolgen bleiben erhalten.

</details>

---

## Begleit-Ökosystem

| Repository | Rolle | Highlights |
|---|---|---|
| [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) | Kern-Runtime | `sandbox: true`-kompatibler Hot-Loader + Dateibaum-UX, Safe Delete Guard, `/` Slash-Befehle |
| **`aionui-quota-sidebar`** *(dieses Repo)* | Kontingent-Monitor | Echtzeit-Multi-Provider-KI-Kontingent-Seitenleiste, Auto-Höhe, Heute-Reset-Highlight, Drag-Sortierung, 13 Sprachen |
| [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control) | Mission Control | Nativer Hub: Ollama GPU-Manager, Streaming-Workbench, Chats & Aufgaben, 1-Klick-CLI-Updater, Plugin- & Safe-Delete-Verwaltung, 13 Sprachen + RTL |

---

## Lizenz

Lizenziert unter der [Apache License 2.0 (Apache-2.0)](../LICENSE).
