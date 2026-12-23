<p align="center">
  <img src="./docs/xratch-banner.svg" alt="Xratch IDE — Visual SwiftUI Code Generation and Xcode Project Export" width="100%" />
</p>

<h1 align="center">Xratch IDE</h1>

<p align="center">
  Scratch/TurboWarp 기반 블록 편집 환경에서 <strong>SwiftUI 코드 생성</strong>과 <strong>Xcode 프로젝트(.xcodeproj) ZIP 내보내기</strong>에 집중한 시각적 IDE입니다.
</p>

## 핵심 범위 (빌드 없이 코드 생성 및 내보내기 전용)

Xratch IDE는 브라우저 내에서 **네이티브 빌드, Swift 컴파일, 코드 서명, IPA 생성, 기기 설치 및 배포를 수행하지 않습니다.**

- **SwiftUI 코드 생성**: 공통 UI AST와 블록 워크스페이스에서 실시간으로 SwiftUI 소스를 생성합니다.
- **Xcode 프로젝트 내보내기**: 생성된 SwiftUI 소스와 `project.pbxproj`, `Info.plist`, `Assets.xcassets`가 포함된 `.xcodeproj` ZIP을 내려받습니다.
- **실제 빌드**: 내보낸 ZIP을 macOS의 **Xcode**에서 직접 열어 빌드·실행·서명해야 합니다.

## 주요 기능

- **통합 UI 스튜디오 (무대 자리 대체)**: 오른쪽 무대 영역에 선택한 시뮬레이터 기기 비율(`iPhone 16 Pro`, `iPhone SE`, `iPhone 16 Pro Max`, `iPad 세로/가로`)의 다크 스튜디오 프리뷰가 상시 배치됩니다.
- **디자인 / 프리뷰 전환 & 유리(Glass) 토글**: 디자인 모드에서 요소를 직접 선택·배치하고, 프리뷰 모드에서 버튼·토글·슬라이더·텍스트필드·탭 전환을 확인하며 미리보기 전용 유리 질감을 켜고 끌 수 있습니다.
- **SwiftUI 문법 기반 드래그-스냅 배치**:
  - 카드형 팔레트(`⋮⋮` 핸들, `container` 배지)에서 시뮬레이터나 계층 트리로 드래그해 배치합니다.
  - 리프 요소 내부 삽입, `NavigationStack` / `TabView` 중첩, `TabView` 최상위 `Spacer`·`Divider` 단독 배치, 순환 이동을 차단하고 안내합니다.
  - 배치·이동·인라인 편집 결과는 **Blockly `xratchui_*` 블록**과 **실시간 SwiftUI 코드 뷰**에 즉시 반영됩니다.
- **구조 검증 기반 Xcode ZIP 내보내기**: 배포 타깃 호환성(예: `NavigationStack`은 iOS 16+)과 프로젝트 구조를 검사한 뒤 ZIP으로 패키징합니다.

## 시작하기

Node.js와 npm이 필요합니다.

```sh
npm install
npm start
```

개발 서버는 기본 포트 `8601`에서 시작합니다.

```sh
# Swift 코드 생성 및 UI AST 테스트
npm run test:swift-codegen

# GUI 린트 및 단위 테스트
npm test
```

## 프로젝트 구조

- `src/containers/ui-stage-studio.jsx`: 무대 자리를 대체하는 통합 UI 디자이너 & 시뮬레이터 프리뷰
- `src/containers/ui-designer-tab.jsx`: 카드형 팔레트, 인라인 편집 계층 트리, 속성 인스펙터, 실시간 SwiftUI 코드 미리보기
- `src/lib/ui-project-context.jsx`: UI AST · 선택 상태 · 시뮬레이터 기기 · Blockly 블록 양방향 동기화
- `swift-codegen/`: GUI/VM과 분리된 SwiftUI AST 문법 검증, 코드 생성기, Xcode ZIP 패키징 모듈
- `docs/xratch-banner.svg`: `Glow-X` 로고 기반 애니메이션 README 배너
- `static/xratch-logo.svg`: 웹 앱 브랜드 로고 및 SVG 파비콘

## 라이선스와 출처

GUI 기반 코드는 **GPL-3.0**, `scratch-vm/`의 VM 기반 코드는 **MPL-2.0** 조건을 따릅니다. 원본 라이선스와 저작권 고지를 각 디렉터리에 보존했습니다. TurboWarp upstream README 사본은 `docs/UPSTREAM_TURBOWARP_README.md`에 있습니다.

- Upstream: [TurboWarp/scratch-gui](https://github.com/TurboWarp/scratch-gui), [TurboWarp/scratch-vm](https://github.com/TurboWarp/scratch-vm)
