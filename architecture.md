# Xratch IDE 아키텍처

## 기준 구조
저장소 루트는 React 기반 TurboWarp Scratch GUI이며 `scratch-vm/`은 VM의 소스 패키지다. 두 프로젝트는 같은 저장소에 있지만 런타임 책임은 분리한다. upstream 원본 파일을 대규모 재작성하지 않고 Xratch 변경은 독립 디렉터리와 좁은 통합점에 둔다. TurboWarp GUI는 GPL-3.0, VM은 MPL-2.0이므로 두 라이선스 고지와 출처를 유지한다.

## Swift 생성 경계
`swift-codegen/`은 Scratch SB3 프로젝트 JSON을 입력으로 받는 독립 Node 패키지다. VM을 실행하거나 수정하지 않고 블록 그래프를 읽어 SwiftUI 텍스트를 생성한다. 첫 버전은 숫자/문자 리터럴, 산술식, `looks_say` 출력만 지원한다. 미지원 opcode는 생성 결과의 `diagnostics`에 명시하며, 표현할 수 없는 기능을 제거했다고 가장하지 않는다. 향후 VM 연결은 GUI가 전달한 프로젝트 구조를 읽기 전용으로 제공하는 어댑터로 한다.

## UI/테마
Scratch GUI의 기존 Theme·Blockly toolbox 파이프라인을 우선 재사용한다. Xratch 브랜드 보라색은 인터페이스 강조색으로 적용하고, 각 Scratch 카테고리의 구별 가능한 색은 유지한다. Apple UI Designer, 경량 시뮬레이터, 빌드 어댑터는 후속 독립 모듈로 둔다.

## 실행과 검증
GUI의 기존 `npm start`, lint/unit 테스트를 기준으로 한다. Swift 생성기는 자체 Node 테스트를 갖는다. VM 런타임, 생성기, React 표시 계층은 별도 검증한다. 이 개발 환경에는 Apple Xcode/SDK가 보장되지 않으므로 실제 iOS/macOS 빌드 및 서명은 검증 대상이라 주장하지 않는다.
