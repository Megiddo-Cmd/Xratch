# Xratch IDE

Xratch는 Scratch/TurboWarp의 블록 기반 작업 흐름을 바탕으로 Swift 및 SwiftUI 앱 개발을 돕는 시각적 IDE입니다. GUI는 TurboWarp Scratch GUI를 기반으로 저장소 루트에 있고, VM 소스는 `scratch-vm/`에 있습니다.

## 시작하기

Node.js와 npm이 필요합니다.

```sh
npm install
npm start
```

GUI 개발 서버는 기본 포트 `8601`에서 시작합니다. Swift 코드 생성기의 독립 테스트는 다음처럼 실행할 수 있습니다.

```sh
npm run test:swift-codegen
```

GUI 자체 검사는 `npm test`로 실행합니다. VM 검사는 의존성이 설치된 환경에서 `cd scratch-vm && npm test`로 실행합니다.

## Swift 생성 첫 단계

`swift-codegen/`은 GUI와 VM 실행 엔진에서 분리된 코드 생성 모듈입니다. 현재 숫자·문자 리터럴, 산술 reporter, Scratch `say` 블록을 SwiftUI 코드로 변환하고, 미지원 opcode는 진단 목록에 표시합니다. GUI의 Swift 탭은 블록 워크스페이스 변경에 따라 결과를 갱신합니다. 아직 코드 편집→블록 역변환, Apple 전용 블록 전체, 네이티브 Apple SDK 빌드·서명 기능은 구현되지 않았습니다.

## 라이선스와 출처

GUI 기반 코드는 GPL-3.0, `scratch-vm/`의 VM 기반 코드는 MPL-2.0 조건을 따릅니다. 원본 라이선스와 저작권 고지를 각 디렉터리에 보존했습니다. TurboWarp upstream README 사본은 `docs/UPSTREAM_TURBOWARP_README.md`에 있습니다. upstream 출처는 [TurboWarp/scratch-gui](https://github.com/TurboWarp/scratch-gui) 및 [TurboWarp/scratch-vm](https://github.com/TurboWarp/scratch-vm)입니다.
