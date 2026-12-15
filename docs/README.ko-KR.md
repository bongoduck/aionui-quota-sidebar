# AionUI 멀티 프로바이더 실시간 AI 할당량 사이드바 플러그인

[English](../README.md) | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja-JP.md) | **한국어** | [Русский](README.ru-RU.md) | [Deutsch](README.de-DE.md) | [Español](README.es-ES.md)

AionUI용 실시간 AI 할당량 및 잔액 모니터(Antigravity, Codex, Claude Code, OpenRouter, DeepSeek, SiliconFlow, Moonshot 지원). 연결된 공급자만 자동 표시하며 작업 실행 직후 자동 갱신되고 0ms로 즉시 열립니다(13개 언어 지원).

![AionUI Quota Sidebar Preview](assets/preview.svg)

- 연결된 공급자 자동 감지 및 체크박스로 자유롭게 표시/숨김
- 작업 완료 직후 이벤트 기반 자동 갱신
- 0ms 즉시 팝업 표시로 대기 시간 제거
- AionUI 공식 13개 언어 완벽 지원
- 독립 마커 블록으로 다른 플러그인과 충돌 없이 공존

## 빠른 설치 (Node.js >= 20, npm install 불필요)

- Windows 원클릭 설치: `scripts/APPLY.cmd` 더블클릭 (AionUI 자동 종료/적용/재시작). 제거는 `scripts/UNINSTALL.cmd`.
- 크로스 플랫폼 CLI (Windows / macOS / Linux):
```bash
node src/deploy.mjs apply
node src/deploy.mjs uninstall
```

## 함께 사용 가능한 AionUI 플러그인

- [`aionui-plugin-loader`](https://github.com/bongoduck/aionui-plugin-loader)
- [`aionui-mission-control`](https://github.com/bongoduck/aionui-mission-control)

## MIT 라이선스

[MIT](../LICENSE)
