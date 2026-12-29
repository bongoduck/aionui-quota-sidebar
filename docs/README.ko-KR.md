<div align="center">

# AionUI Quota Sidebar

**[AionUi](https://github.com/iOfficeAI/AionUi)용 실시간 멀티 프로바이더 AI 할당량·잔액 사이드바**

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
  <strong>한국어</strong> ·
  <a href="README.ru-RU.md">Русский</a> ·
  <a href="README.de-DE.md">Deutsch</a> ·
  <a href="README.es-ES.md">Español</a>
</p>

<br>

<img src="assets/preview.svg" alt="AionUI Quota Sidebar" width="900">

</div>

<br>

[`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) 기반 핫로드 플러그인 — 외부 의존성 0, **13개 언어 내장**, **공식 초기화 레이더 내장**, **작업 완료 자동 새로고침**, **0 ms 즉시 팝업**.

> [!TIP]
> **로더 별도 설치 불필요**: 첫 `APPLY.cmd` 실행 시 `aionui-plugin-loader`를 자동으로 부트스트랩하며 이후 업데이트는 `app.asar`를 재패킹하지 않습니다.

---

## 핵심 기능

- **프로바이더별 자동 높이 및 부드러운 캐러셀** — 활성화된 프로바이더의 모든 모델을 잘림 없이 표시하며 가로 슬라이드 전환과 드래그 순서 변경을 지원합니다.
- **오늘 리셋 강조 및 4px 통일 바** — 깔끔한 그린 바, 오늘 리셋 배지, 고정폭 숫자 정렬, 좌측 하단 요약 도트 + 호버 카드(Antigravity 요약은 기본 `Gemini Models` 풀을 추적하며 호버/확장 패널에 전체 모델 풀 유지).
- **활성 대화 자동 추적 및 이벤트 새로고침** — 열린 `/conversation/:id` 프로바이더를 자동 반영하고 에이전트 턴 종료 직후 할당량을 갱신하며 AionUI의 13개 내장 언어와 실시간 동기화됩니다.
- **공식 초기화 레이더 및 1회성 알림 내장 (v1.2.0)** — **Codex Resets · RESET / RADAR · LimitReset** 공지를 전용 소식 탭에 통합하고 단일 행 필터, **더보기 ▾** 드롭다운 및 설정 내 추적 대상 토글을 제공합니다. 새 예고 또는 오늘 초기화 감지 시 좌측 하단에 절제된 인디고/틸 1회성 신호(열면 즉시 해제, 읽은 뒤 재알림 없음), 툴팁 하단 요약, 13개 언어 중복 방지 데스크톱 알림을 표시합니다(모두 설정 가능).
- **안정 실행 및 확장 슬롯** — Windows Node 22+ `.cmd`/`.bat` 안전 실행, 지수 백오프, 접힌 사이드바 모드, `window.__aionQuotaRegisterTab` 지원.

---

## 지원 프로바이더

| 프로바이더 | 검증 상태 | 데이터 소스 |
|---|---|---|
| **Antigravity** | 검증됨 (Windows 11) | 로컬 `agy` CLI |
| **OpenAI Codex** | 검증됨 (Windows 11) | 로컬 `codex` app-server JSON-RPC |
| **Claude Code (OAuth)** | 실험적 (Beta) | 로컬 OAuth 사용량 엔드포인트 |
| **OpenRouter / DeepSeek / SiliconFlow / Moonshot** | 실험적 (Beta) | AionUI 설정 API 키 (메인 프로세스 전용) |

기본적으로 현재 기기에서 감지된 프로바이더만 활성화되며 톱니바퀴 아이콘에서 언제든 전환·정렬할 수 있습니다.

> [!IMPORTANT]
> **보안 및 개인정보 보호**: API 키는 Electron 메인 프로세스 내부에서만 읽으며 렌더러나 로그에 절대 노출되지 않습니다. 모든 IPC는 `senderFrame` 출처를 검증합니다.

---

## 3단계 빠른 설치

### 방법 A · AI 에이전트에게 맡겨 자동 설치 (가장 빠름)
이 저장소 GitHub URL을 **AionUI**, **Antigravity**, **Codex CLI** 또는 **Claude Code**에 붙여넣고 아래처럼 요청하세요:
> https://github.com/bongoduck/aionui-quota-sidebar 를 이 PC에 설치해 줘. 로컬에 clone하고 Node.js >= 20 확인 후 설치 스크립트를 점검한 다음 `node src/deploy.mjs apply` 를 실행하고(사용자 지정 경로면 `--asar` 전달) status 결과를 알려 줘.

### 방법 B · 수동 3단계 설치

#### 1단계 · 사전 요구 사항
- **[AionUi](https://github.com/iOfficeAI/AionUi)** 데스크톱 앱이 설치되어 있어야 합니다.
- **Node.js `>= 20`** 이 PATH에 설정되어 있어야 합니다(`node -v` 확인). `npm install` 불필요.

#### 2단계 · 저장소 내려받기
```bash
git clone https://github.com/bongoduck/aionui-quota-sidebar.git
cd aionui-quota-sidebar
```
*(또는 **Releases** / **Code → Download ZIP**에서 압축을 내려받아 풀 수 있습니다.)*

#### 3단계 · 설치 및 AionUI 재시작
- **Windows (원클릭)**: `scripts/APPLY.cmd` 더블 클릭으로 설치/업데이트, `scripts/UNINSTALL.cmd`로 이 플러그인만 깔끔하게 제거합니다.
- **크로스 플랫폼 CLI (Windows / macOS / Linux)**: 
```bash
node src/deploy.mjs apply
node src/deploy.mjs status
node src/deploy.mjs uninstall
```

---

## 지원 플랫폼

| 플랫폼 | 상태 | 비고 |
|---|---|---|
| **Windows 11 (x64)** | 검증 완료 | 표준 및 포터블 AionUI 2.2.2 검증 완료(쓰기 권한 검사 포함) |
| **macOS** | 실험적 지원 | `app.asar` 패치 후 ad-hoc `codesign` 자동 수행 |
| **Linux** | 실험적 지원 | `/opt/AionUi` 자동 감지 및 `--asar` 경로 지정 지원 |

---

## FAQ 및 문제 해결

<details>
<summary><strong>사용자 지정 `app.asar` / 포터블 `userData` 경로</strong></summary>

```bash
node src/deploy.mjs apply --asar "/path/to/AionUi/resources/app.asar"
node src/deploy.mjs apply --user-data "/path/to/userData" --no-relaunch
```

</details>

<details>
<summary><strong>프로바이더가 보이지 않을 때</strong></summary>

자동 감지는 로컬 CLI(`agy`, `codex`) 또는 AionUI에 등록된 API 키가 있는 항목만 켭니다. 팝업 우측 상단 **톱니바퀴 아이콘**에서 수동으로 활성화하세요.

</details>

<details>
<summary><strong>AionUI 업데이트 후 사이드바가 사라진 경우</strong></summary>

`scripts/APPLY.cmd`를 한 번 다시 실행하면 기존 순서와 설정이 그대로 복구됩니다.

</details>

---

## 동일 생태계 저장소

| 저장소 | 역할 | 주요 기능 |
|---|---|---|
| [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader) | 코어 런타임 | `sandbox: true` 호환 핫 로더 + 파일 트리 UX, 안전 삭제 가드, `/` 슬래시 명령 |
| **`aionui-quota-sidebar`** *(현재 저장소)* | 할당량 모니터 | 실시간 멀티 프로바이더 AI 할당량 사이드바, 자동 높이, 오늘 리셋 강조, 드래그 정렬, 13개 언어 |
| [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control) | 미션 컨트롤 | 네이티브 통합 허브: 로컬 Ollama GPU 관리, 스트리밍 워크벤치, 대화/작업, 원클릭 업데이트, 플러그인 및 안전 삭제 관리, 13개 언어 + RTL |

---

## 라이선스

[Apache License 2.0 (Apache-2.0)](../LICENSE) 라이선스를 따릅니다.
