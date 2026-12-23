<p align="center">
  <img src="./docs/xratch-banner.svg" alt="Xratch IDE — Visual Swift &amp; SwiftUI Code Generation Studio" width="100%" />
</p>

<h1 align="center">Xratch IDE</h1>

<p align="center">
  A cosmic dark-glass visual IDE focused strictly on <strong>Swift &amp; SwiftUI code generation</strong> and <strong>Xcode project (<code>.xcodeproj</code>) ZIP export</strong>.
</p>

---

## Scope &amp; Non-Goals

Xratch IDE **does not** perform native Swift compilation, Xcode builds, code signing, IPA generation, device installation, or App Store distribution inside the browser.

- **What Xratch generates:** Clean SwiftUI source code (`ContentView.swift`, app entry point) from a shared UI AST and visual block workspace.
- **What Xratch exports:** A structurally validated `.xcodeproj` ZIP archive (`project.pbxproj`, `Info.plist`, `Assets.xcassets`, generated Swift files, and export notes).
- **How you build:** Unzip the archive on macOS and open the `.xcodeproj` in **Xcode** to compile, sign, and run on a simulator or device.

---

## Design Language &amp; Palette

Xratch is permanently locked to a **Cosmic Purple Dark Glass** aesthetic inspired by translucent glass surfaces and Apple-style frosted controls.

| Token | Value | Role |
| :--- | :--- | :--- |
| Deep Space Base | `#0b0718` → `#1d103d` | Nebula gradient backdrop |
| Primary Violet | `#5a00ff` | Brand core, active states, `import` blocks |
| Electric Purple | `#7c3aed` | Glass surface tint, snap indicators, active pills |
| Glow Magenta | `#bf00ff` / `#e879f9` | Emblem gradient, selection glow, highlights |
| Glass Border | `rgba(214, 186, 255, 0.26)` | Hairline bevel framing &amp; specular rim sheen |

---

## Key Features

### 1. Integrated UI Stage Studio (No Sprites, No Scratch Stage)
The legacy Scratch Stage and Sprite/Target pane have been completely removed. In their place sits an always-visible, floating **UI Stage Studio** sized to real simulator device ratios:
- **Devices:** `iPhone 16 Pro (393×852)`, `iPhone SE (375×667)`, `iPhone 16 Pro Max (440×956)`, `iPad Portrait (768×1024)`, and `iPad Landscape (1024×768)`.
- **Modes:** Switch between **Design** (select, drag-reorder, snap-drop from palette) and **Preview** (interact with buttons, toggles, sliders, text fields, and tabs).
- **Glass Preview Toggle:** Preview-only frosted glass surface inside the device frame with Dynamic Island chrome.

### 2. Grammar-Aware Drag &amp; Snap Placement
Dragging components from the palette or moving existing nodes enforces SwiftUI layout rules before modifying the tree:
- Axis-aware snap lines (`HStack` snaps left/right; vertical containers snap top/bottom; valid containers highlight for drop-inside).
- Automatically blocks invalid structures such as leaf nodes receiving children, nested `NavigationStack` / `TabView`, standalone `Spacer` / `Divider` directly inside `TabView`, and cyclic ancestor-into-descendant drops.
- Every drop immediately updates the shared UI AST, synchronizes the Blockly workspace, and regenerates SwiftUI code.

### 3. Pure Swift / SwiftUI Block System
All legacy Scratch categories (`Motion`, `Looks`, `Sound`, `Events`, `Control`, `Sensing`, `Operators`, `My Blocks`) have been removed.
- **`import` tab (2 blocks only):** A **hat-shaped** `import [MODULE]` block and a **command-shaped** `import [MODULE]` block.
- **C-Block wrapping shapes (`{ }`):** `struct`, `enum`, `protocol`, `extension`, `init`, `VStack`/`HStack`/`ZStack`/`List`/`ScrollView`/`NavigationStack`/`TabView`, `func`, `if`, `ForEach`, and `switch` all render with wrapping C-block mouths (`BlockType.CONDITIONAL`).
- **Variables:** Native **"Make a Variable"** workflow (`custom="VARIABLE"`) paired with typed `@State`, `@Binding`, and `let` blocks supporting `String`, `Int`, `Double`, `Bool`, `[String]`, and `Color`.
- **Swift Framework Modules (Extensions):** `Foundation`, `Combine`, `SwiftData`, `MapKit`, `Charts`, `Observation`, and `AVFoundation`.

### 4. Cosmic Apple Glass TabView &amp; Controls
- **Frosted Pill TabView:** Cleanly switch between **Blocks**, **Swift Code**, and **UI Tree** without cramped legacy editor tabs.
- **Language &amp; Accessibility Menu:** Theme/block-color/accent switchers have been removed so this menu focuses exclusively on **Language** selection, **Auto-Translate Block Names** (`ko`, `en`, `ja`, `zh`), **Readability Mode**, and **Low-Glass (Memory-Saver) Mode**.
- **Memory-Saver Prompt:** When a workspace reaches **40+ blocks**, Xratch displays a **"Save Memory"** glass banner offering a one-click toggle to reduce glass blur, block shadows, and floating animations.
- **Advanced Settings Integration:** Choose your **Xcode project type** (`iOS App`, `macOS App`, `Multiplatform App`, `Widget Extension`, `App Clip`, `iOS App + Unit Tests`), configure **minimum OS target (`18.0` / `26.0`)**, and open floating glass drawers for **UI Designer**, **Swift Code**, and **Xcode Export**.

---

## Getting Started

Requires **Node.js** and **npm**.

```sh
npm install
npm start
```

The development server runs on `http://localhost:8601`.

### Production Build &amp; Tests

```sh
# Production static build (used by Vercel)
ROOT=/ npm run webpack

# SwiftUI AST, syntax rules, and Xcode exporter tests
npm run test:swift-codegen

# GUI lint and unit tests
npm test
```

---

## Project Structure

| Path | Description |
| :--- | :--- |
| `src/containers/ui-stage-studio.jsx` | Integrated floating device simulator &amp; drag-snap canvas |
| `src/containers/ui-designer-tab.jsx` | 2-column card palette, inline-editable hierarchy tree, root drop zone, live SwiftUI preview |
| `src/containers/xcode-export-tab.jsx` | Xcode project ZIP exporter synced with Advanced Settings (`18.0`–`26.0`) |
| `src/components/glass-surface/` | ReactBits-inspired volumetric `GlassSurface` component (SVG refraction + blur) |
| `src/components/menu-bar/settings-menu.jsx` | Cosmic Apple Language, Auto-Translate, Readability &amp; Low-Glass menu |
| `src/lib/make-toolbox-xml.js` | Swift/SwiftUI-only Blockly toolbox definition |
| `src/lib/xcode-settings.js` | Shared Xcode project type &amp; deployment target (`18.0`–`26.0`) store |
| `src/lib/xratch-preferences.js` | Shared multilingual labels, readability mode &amp; low-glass mode store |
| `scratch-vm/src/extensions/xratchui/` | Swift/SwiftUI C-blocks, hat/command `import` blocks &amp; modifiers |
| `swift-codegen/` | Isolated UI AST validator, drag-snap helpers, SwiftUI codegen &amp; `.xcodeproj` ZIP builder |
| `docs/xratch-banner.svg` | Animated cosmic purple hero banner built from the Xratch Glow-X emblem |

---

## License &amp; Attribution

- GUI code is licensed under **GPL-3.0**.
- `scratch-vm/` is licensed under **MPL-2.0**.
- Original copyright and license notices are preserved in each directory.
- Upstream reference: [TurboWarp/scratch-gui](https://github.com/TurboWarp/scratch-gui) and [TurboWarp/scratch-vm](https://github.com/TurboWarp/scratch-vm).
- Upstream TurboWarp README copy is retained at `docs/UPSTREAM_TURBOWARP_README.md`.
