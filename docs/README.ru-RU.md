<div align="center">

# AionUI Quota Sidebar

**Панель мониторинга квот и балансов AI-провайдеров в реальном времени для [AionUi](https://github.com/iOfficeAI/AionUi)**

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
  <strong>Русский</strong> ·
  <a href="README.de-DE.md">Deutsch</a> ·
  <a href="README.es-ES.md">Español</a>
</p>

<br>

<img src="assets/preview.svg" alt="AionUI Quota Sidebar" width="900">

</div>

<br>

Работает на базе [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) — ноль зависимостей, **13 языков**, **встроенный радар сбросов**, **обновление по завершении задач** и **мгновенное открытие 0 мс**.

> [!TIP]
> **Отдельная установка загрузчика не нужна**: первый запуск `APPLY.cmd` сам настроит `aionui-plugin-loader`, а дальнейшие обновления ставятся без перепаковки `app.asar`.

---

## Возможности

- **Автовысота по провайдеру и плавная карусель** — все модели активного провайдера видны целиком, с плавным переключением и перетаскиванием вкладок.
- **Подсветка сброса сегодня и единые полосы `4px`** — чёткая табличная вёрстка цифр, бирюзовые метки сегодняшнего сброса и компактный индикатор внизу слева (для Antigravity отслеживает основной пул `Gemini Models`, сохраняя все пулы в карточке наведения и развёрнутой панели).
- **Автоследование за активным чатом** — синхронизирует нижний индикатор с текущим `/conversation/:id` обновляет квоту после хода агента и в реальном времени синхронизирует все 13 встроенных языков AionUI.
- **Встроенный радар официальных сбросов и однократные оповещения (v1.2.0)** — объединяет объявления из **Codex Resets · RESET / RADAR · LimitReset** во вкладке новостей с однострочным фильтром, меню **Ещё ▾** и выбором отслеживаемых продуктов в настройках. Новые анонсы и сегодняшние сбросы отмечаются спокойным индиго/бирюзовым однократным сигналом на кнопке (сбрасывается при открытии, прочитанное не повторяется), строкой в подсказке и дедуплицированными уведомлениями на 13 языках.
- **Надёжный запуск и расширяемость** — безопасный вызов `.cmd`/`.bat` на Windows Node 22+, экспоненциальный backoff, компактный режим и слот `window.__aionQuotaRegisterTab`.

---

## Поддерживаемые провайдеры

| Провайдер | Статус проверки | Источник данных |
|---|---|---|
| **Antigravity** | Проверено (Windows 11) | Локальный `agy` CLI |
| **OpenAI Codex** | Проверено (Windows 11) | Локальный `codex` app-server JSON-RPC |
| **Claude Code (OAuth)** | Экспериментально (Beta) | Локальный OAuth usage endpoint |
| **OpenRouter / DeepSeek / SiliconFlow / Moonshot** | Экспериментально (Beta) | API-ключ из AionUI (только main-процесс) |

По умолчанию включаются только реально найденные на машине провайдеры; порядок и видимость настраиваются через иконку шестерёнки.

> [!IMPORTANT]
> **Безопасность и приватность**: API-ключи читаются строго внутри main-процесса Electron и никогда не передаются в renderer или логи. Все IPC проверяют `senderFrame`.

---

## Быстрый старт за 3 шага

### Вариант A · Установка через AI-агента (быстрее всего)
Просто отправьте ссылку на этот репозиторий в **AionUI**, **Antigravity**, **Codex CLI** или **Claude Code** с запросом:
> Установи https://github.com/bongoduck/aionui-quota-sidebar на этом ПК: клонируй репозиторий локально, проверь Node.js >= 20, просмотри скрипт установки, выполни `node src/deploy.mjs apply` (указав `--asar` при нестандартном пути) и выведи результат status.

### Вариант B · Ручная установка за 3 шага

#### Шаг 1 · Требования
- Установленное настольное приложение **[AionUi](https://github.com/iOfficeAI/AionUi)**.
- **Node.js `>= 20`** в PATH (проверьте через `node -v`). `npm install` не требуется.

#### Шаг 2 · Получить проект
```bash
git clone https://github.com/bongoduck/aionui-quota-sidebar.git
cd aionui-quota-sidebar
```
*(Или скачайте и распакуйте ZIP из **Releases** / **Code → Download ZIP**.)*

#### Шаг 3 · Установить и перезапустить AionUI
- **Windows (в 1 клик)**: Двойной клик по `scripts/APPLY.cmd` для установки/обновления, `scripts/UNINSTALL.cmd` — для удаления только этого плагина.
- **Кроссплатформенный CLI (Windows / macOS / Linux)**: 
```bash
node src/deploy.mjs apply
node src/deploy.mjs status
node src/deploy.mjs uninstall
```

---

## Поддержка платформ

| Платформа | Статус | Примечания |
|---|---|---|
| **Windows 11 (x64)** | Проверено | Протестировано на AionUI 2.2.2 (обычная и portable-установка, проверка прав записи) |
| **macOS** | Экспериментально | Включает автоматический ad-hoc `codesign` после патча `app.asar` |
| **Linux** | Экспериментально | Автопоиск `/opt/AionUi` и ручное указание `--asar` |

---

## FAQ и решение проблем

<details>
<summary><strong>Пользовательский путь к `app.asar` / `userData`</strong></summary>

```bash
node src/deploy.mjs apply --asar "/path/to/AionUi/resources/app.asar"
node src/deploy.mjs apply --user-data "/path/to/userData" --no-relaunch
```

</details>

<details>
<summary><strong>Почему провайдер не отображается?</strong></summary>

Автоопределение включает только доступные CLI (`agy`, `codex`) и провайдеры с настроенными ключами в AionUI. Откройте **шестерёнку** в окне квот, чтобы включить вручную.

</details>

<details>
<summary><strong>Панель пропала после обновления AionUI</strong></summary>

Запустите `scripts/APPLY.cmd` один раз — загрузчик переподключится, а все настройки и порядок вкладок сохранятся.

</details>

---

## Экосистема репозиториев

| Репозиторий | Роль | Ключевые возможности |
|---|---|---|
| [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) | Базовый рантайм | Hot-loader с поддержкой `sandbox: true` + UX дерева файлов, Safe Delete Guard, `/` слэш-команды |
| **`aionui-quota-sidebar`** *(этот репозиторий)* | Монитор квот | Панель квот AI в реальном времени, автовысота, подсветка сброса сегодня, drag-and-drop, 13 языков |
| [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control) | Центр управления | Нативный хаб: Ollama GPU, потоковый верстак, чаты и задачи, обновление CLI в 1 клик, настройки плагинов и Safe Delete, 13 языков + RTL |

---

## Лицензия

Распространяется под лицензией [Apache License 2.0 (Apache-2.0)](../LICENSE).
