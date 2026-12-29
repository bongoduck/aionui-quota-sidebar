<div align="center">

# AionUI Quota Sidebar

**Barra lateral multi-proveedor de cuotas y saldos de IA en tiempo real para [AionUi](https://github.com/iOfficeAI/AionUi)**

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
  <a href="README.de-DE.md">Deutsch</a> ·
  <strong>Español</strong>
</p>

<br>

<img src="assets/preview.svg" alt="AionUI Quota Sidebar" width="900">

</div>

<br>

Impulsado por [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) — cero dependencias, **13 idiomas**, **radar oficial de reinicios integrado**, **actualización por eventos** y **apertura instantánea en 0 ms**.

> [!TIP]
> **Sin instalación separada del cargador**: la primera ejecución de `APPLY.cmd` instala automáticamente `aionui-plugin-loader`.

---

## Características

- **Vista autoajustable y carrusel fluido** — Cada proveedor muestra todos sus modelos sin recortes con transición horizontal y reordenación arrastrando.
- **Resaltado de reinicio hoy y barras `4px`** — Barras limpias, cifras tabulares e indicador compacto inferior izquierdo con tarjeta emergente (el resumen de Antigravity sigue el pool principal `Gemini Models` y conserva todos los pools en la vista desplegada y hover).
- **Seguimiento automático de conversación** — Refleja el proveedor del `/conversation/:id` activo actualiza al finalizar cada turno y sincroniza en tiempo real los 13 idiomas integrados de AionUI.
- **Radar oficial de reinicios integrado y avisos de un solo uso (v1.2.0)** — Reúne anuncios de **Codex Resets · RESET / RADAR · LimitReset** en una pestaña de avisos con barra de filtros de una línea, menú **Más ▾** y selección de productos en ajustes. Los nuevos anuncios o reinicios de hoy muestran una señal discreta índigo/turquesa en el botón (se oculta al abrir y no se repite), un resumen al pie del tooltip y notificaciones de escritorio deduplicadas en 13 idiomas.
- **Ejecución resiliente y extensible** — Lanza `.cmd`/`.bat` con seguridad en Windows Node 22+, backoff exponencial, modo compacto y `window.__aionQuotaRegisterTab`.

---

## Proveedores compatibles

| Proveedor | Verificación | Fuente de datos |
|---|---|---|
| **Antigravity** | Verificado (Windows 11) | CLI local `agy` |
| **OpenAI Codex** | Verificado (Windows 11) | `codex` app-server JSON-RPC local |
| **Claude Code (OAuth)** | Experimental (Beta) | Endpoint OAuth local |
| **OpenRouter / DeepSeek / SiliconFlow / Moonshot** | Experimental (Beta) | Clave API de AionUI (solo proceso principal) |

Por defecto solo activa los proveedores detectados en tu equipo; puedes cambiarlos o reordenarlos desde el icono de engranaje.

> [!IMPORTANT]
> **Seguridad y privacidad**: las claves API se leen exclusivamente en el proceso principal de Electron y nunca llegan al renderer ni a los registros. Cada IPC valida `senderFrame`.

---

## Inicio rápido en 3 pasos

### Opción A · Deja que tu agente de IA lo instale (más rápido)
Pega la URL de este repositorio en **AionUI**, **Antigravity**, **Codex CLI** o **Claude Code** y envía:
> Instala https://github.com/bongoduck/aionui-quota-sidebar en este equipo: clónalo localmente, verifica Node.js >= 20, revisa el script, ejecuta `node src/deploy.mjs apply` (añadiendo `--asar` si AionUI está en una ruta personalizada) y muestra el resultado de status.

### Opción B · Instalación manual en 3 pasos

#### Paso 1 · Requisitos previos
- Aplicación de escritorio **[AionUi](https://github.com/iOfficeAI/AionUi)** instalada.
- **Node.js `>= 20`** disponible en PATH (verificar con `node -v`). No requiere `npm install`.

#### Paso 2 · Obtener el repositorio
```bash
git clone https://github.com/bongoduck/aionui-quota-sidebar.git
cd aionui-quota-sidebar
```
*(O descarga y descomprime el ZIP desde **Releases** / **Code → Download ZIP**.)*

#### Paso 3 · Instalar y reiniciar AionUI
- **Windows (1 clic)**: Doble clic en `scripts/APPLY.cmd` para instalar/actualizar y `scripts/UNINSTALL.cmd` para quitar solo este plugin.
- **CLI multiplataforma (Windows / macOS / Linux)**: 
```bash
node src/deploy.mjs apply
node src/deploy.mjs status
node src/deploy.mjs uninstall
```

---

## Plataformas compatibles

| Plataforma | Estado | Notas |
|---|---|---|
| **Windows 11 (x64)** | Verificado | Probado en AionUI 2.2.2 (estándar y portable, incluye control de permisos) |
| **macOS** | Experimental | Incluye firma ad-hoc `codesign` tras parchear `app.asar` |
| **Linux** | Experimental | Detecta `/opt/AionUi` y admite `--asar` personalizado |

---

## Preguntas frecuentes y solución de problemas

<details>
<summary><strong>Rutas personalizadas `app.asar` / `userData`</strong></summary>

```bash
node src/deploy.mjs apply --asar "/path/to/AionUi/resources/app.asar"
node src/deploy.mjs apply --user-data "/path/to/userData" --no-relaunch
```

</details>

<details>
<summary><strong>¿Por qué no aparece mi proveedor?</strong></summary>

La autodetección activa únicamente CLIs locales detectados (`agy`, `codex`) o claves API configuradas en AionUI. Pulsa el **engranaje** para activarlo manualmente.

</details>

<details>
<summary><strong>La barra desapareció tras actualizar AionUI</strong></summary>

Vuelve a ejecutar `scripts/APPLY.cmd` una vez: tus proveedores y el orden personalizado se conservan.

</details>

---

## Ecosistema complementario

| Repositorio | Rol | Destacado |
|---|---|---|
| [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) | Runtime base | Hot-loader compatible con `sandbox: true` + árbol de archivos, Safe Delete Guard y comandos `/` |
| **`aionui-quota-sidebar`** *(este repo)* | Monitor de cuotas | Barra lateral multi-proveedor en tiempo real, altura automática, resaltado de reinicio hoy, reordenación por arrastre, 13 idiomas |
| [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control) | Centro de control | Hub nativo completo: Ollama GPU, banco de trabajo streaming, chats y tareas, actualizador CLI en 1 clic, gestor de plugins y Safe Delete, 13 idiomas + RTL |

---

## Licencia

Licenciado bajo [Apache License 2.0 (Apache-2.0)](../LICENSE).
