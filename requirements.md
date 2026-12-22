# Xratch IDE 요구사항

## 제품 목표
Xratch는 Scratch/TurboWarp의 블록 편집 경험을 활용해 Swift 및 SwiftUI 앱 개발을 돕는 Apple 플랫폼 시각적 IDE다. 실제 Scratch GUI의 편집·프로젝트 흐름을 유지하면서 블록 의미를 Swift 코드로 변환하며, 존재하지 않는 빌드·시뮬레이터 기능을 완료된 것처럼 표시하지 않는다.

## 핵심 요구사항
- GUI: TurboWarp Scratch GUI 기반, React/Blockly 구조를 보존하고 변경은 작은 단위로 수행한다.
- VM: `scratch-vm/`에 포함된 TurboWarp VM 기반 코드를 보존한다. 실행 경로와 Swift 코드 생성 경로를 분리한다.
- 브랜딩: 제품명 Xratch IDE, 대표색 `#7657E8`, 보조색 `#A995FF`; 라이트/다크 테마를 지원한다.
- 블록: 기존 Scratch 이벤트·흐름·반복·조건·변수·리스트·연산·함수 블록을 유지한다. Apple 전용 UI 및 생명주기 블록은 단계적으로 추가한다.
- Swift 생성: 블록 그래프를 의미 기반 Swift/SwiftUI로 변환한다. 미지원 블록은 진단으로 알리고 조용히 삭제·추측 변환하지 않는다.
- UI Designer, 경량 iOS 프리뷰, Apple 프로젝트 구조·설정, Xcode 기반 빌드/서명은 단계별로 구현한다.
- 실제 Apple SDK/Xcode가 없는 환경에서는 네이티브 빌드 성공을 주장하지 않는다.

## 현재 구현 상태
- [x] TurboWarp GUI 소스를 저장소 루트에 배치하고 VM 소스를 `scratch-vm/`에 보존.
- [x] Xratch `#7657E8` 기본 강조색과 PWA 브랜드 적용. Scratch 카테고리별 구별색은 보존.
- [x] 독립 Swift 코드 생성 수직 기능 및 단위 테스트: 숫자/문자, 산술식, `looks_say`.
- [x] GUI Swift 탭에서 변경에 반응해 생성 결과와 미지원 블록 진단 표시, 코드 복사.
- [ ] Apple UI 전용 블록, UI Designer, 경량 프리뷰.
- [ ] 프로젝트/빌드/확장 시스템.

## 변경 원칙
기존 코드와 라이선스 고지를 보존한다. VM 런타임을 변경하는 경우 독립 테스트를 추가한다. 생성기는 입력을 읽기 전용으로 다루고 실행 상태를 부작용으로 변경하지 않는다.
