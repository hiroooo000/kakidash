# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.4.3] - 2026-12-06

### Added

- **JSON Data Specification & Schema**: Added `docs/JSON_DATA_SPEC.md`, `docs/JSON_DATA_SPEC_ja.md`, and JSON Schema Draft 2020-12 (`docs/schema/kakidash.schema.json`) with schema validation tests and README links.
- **Notification & Confirmation Abstraction with i18n**: Added `notificationHandler` constructor option, `notification` event, and built-in non-blocking toast notifications and confirmation modals supporting English and Japanese locales.
- **Configurable History Limit**: Added `maxHistorySize` constructor option and increased the default undo/redo history limit to `100`.
- **Dark Theme Button**: Added a dark theme toggle button to `LayoutSwitcher`.

### Changed

- **Default Auto-Wrap Width**: Changed the default `maxNodeWidth` to `300` px for automatic text wrapping.
- **Type Alignment**: Aligned `MindMapData` types (`NodeStyle` and `dark` theme) with runtime behavior and regenerated TypeDoc documentation.
- **Architecture & Type Safety**: Fixed `dependency-cruiser` rules, resolved circular dependencies, and removed `any` casts on the internal controller in `Kakidash`.

### Performance

- **Differential Rendering**: Implemented differential DOM and SVG rendering in `SvgRenderer`.
- **Eliminate Double Renders**: Removed redundant double render calls in `MindMapController`.
- **LayoutEngine Reuse**: Reused the `LayoutEngine` instance across renders in `MindMapController`.

### Fixed

- Focus the node closest to the viewport center when pressing arrow keys with no node selected.
- Clean up `interactionOrchestrator` properly in `destroy()`.
- Support `thumbnail` and `imageRef` in image node checks (including Markdown export).
- Preserve initial hidden display state in `StyleEditor`.
- Add anchor download fallback to `ImageExporter`.
- Save undo state before interactive node creation, avoid redundant renders and `model:load` events on undo/redo, defer `saveState` until `pasteImage` succeeds, and remove leftover debug logs.
- Enforce root node invariant on `importData` and register migrated legacy images in `ImageStore` during `loadData`.

### Chore

- Pin GitHub Actions runners in `ci.yml` and `release.yml` to `ubuntu-24.04` for Playwright compatibility.
- Replace fixed `setTimeout` waits with `vi.waitFor` in async unit tests and update E2E snapshots.

## [0.4.1] - 2026-07-22

### Fixed

- Fix image zoom interaction bug introduced in v0.4.0 where pressing the space key on image nodes failed to trigger the zoom modal.

## [0.4.0] - 2026-04-26

### Added

- **Hybrid Image Storage**: Implemented a new strategy to separate large image binaries from the main JSON model to improve performance and git-friendliness.
- **New Public APIs**:
  - `getImages()`: Retrieves all original high-resolution images currently in memory.
  - `gcImages()`: Cleans up unused images from the internal store.
  - `zoomNode(nodeId)`: Explicitly trigger the image zoom modal for a specific node.
- **New Constructor Options**:
  - `getImage`: A callback option to fetch original images from the host environment (e.g., VSCode sidecar folders).
- **Legacy Migration**: Automatic migration of old `.kaki` files (with embedded large images) to the new hybrid format during `loadData()`.

### Changed

- **Internal Data Schema**: Nodes now store `thumbnail` (small Base64) and `imageRef` (ID) instead of the full `image` data.

### Fixed

- Fix layout calculation where image nodes were rendered with incorrect heights.
- Fix interaction on image nodes: double-clicking or pressing Space now correctly triggers the zoom modal instead of opening the text editor.
- Fix various typing errors in test files related to new API interfaces.


## [0.3.2] - 2026-03-17

### Fixed

- Fix markdown export dialog to explicitly allow selecting `.md` files.

## [0.3.1] - 2026-03-16

### Added

- Introduce drag threshold to prevent accidental dragging during clicks and double-clicks.

### Fixed

- Fix clipboard paste issues where image metadata could be mixed or external text could overwrite internal data.

## [0.3.0] - 2026-03-10

### Added

- Add strikethrough text style support and update help modal.
- Migrate drag and drop to pointer events for touch support.

### Refactoring & Architecture

- Decompose god objects (`MindMapController`, `MindMapService`, and `SvgRenderer`).
- Extract specialized services (`ViewportService`, `NavigationService`, `FileIOService`, and `ThemeService`).
- Implement `InteractionOrchestrator` and `CommandBus` to handle specialized interaction handlers.
- Remove presentation state from `Node` entity.

### Fixed

- Fix image paste regression.
- Fix layout bugs and E2E test timeouts due to out-of-viewport nodes.
- Resolve typing and lint errors in test files.

### Documentation

- Update architecture documentation to reflect Node presentation separation and interaction refactoring.
- Update README.ja.md to include strikethrough features.

## [0.2.3] - 2026-02-22

### Added

- Implement differential rendering for selection updates and fix selection style persistence bug.
- Implement CustomCommand registration API and CommandPalette integration.
- Allow disabling command palette features via constructor options.
- Implement help modal with icon explanations and keyboard shortcuts.
- Add blue and red numeric icons (0-9) to command palette.
- Implement Shift+Click multi-selection logic.

### Fixed

- Execute postCreateCommand.sh with bash in devcontainer.
- Export TypedEventEmitter to expose event handling methods in d.ts.
- Prevent duplicate nodes when copying parent-child hierarchy.
- Restore focus after cut operation and undoing paste.
- Resolve typecheck and lint errors.

### Performance

- Implement node ID index (HashMap) for O(1) findNode lookups.
- Implement measureNode and getNodeHeight cache.

### Refactoring

- Split layout_regression E2E test into 5 independent phase tests and optimize performance.
- Extract help modal logic to dedicated component and add dynamic i18n support.
- Consolidate selection restoration and ancestor discovery logic.
- Separate logic tests to `src/features` and ui tests to `tests/components` (Package by Feature transition).
- General architectural refactoring including Shared Kernel, Core Domain, and Application Services.

## [0.2.2] - 2026-02-14

### Added

- Enhanced event system to support VS Code integration.
- Abstracted file I/O interfaces and extracted logic for XMind and SVG.

### Fixed

- Stabilized E2E tests by adjusting timeouts for layout regression checks.
- Resolved type errors in `KakidashEvents.ts` by defining `KakidashCommandArgs`.

### Chore

- Optimized development environment setup and Turbo task configurations.

## [0.2.1] - 2026-02-12

### Added

- Markdown export functionality.
- Image export (PNG/SVG) functionality.
- XMind import functionality.

### Changed

- Reordered command palette items.

### Fixed

- Turbo parallel execution issue causing CI timeouts.

## [0.2.0] - 2026-02-07

### Added

- Individual node width customization via keyboard shortcuts (`Shift + Left/Right`) and API.
- Node editor width now dynamically matches the customized node width.

### Changed

- Updated default keyboard shortcuts:
  - Edit Node: `i`, `Space`, `F2`
  - Bold: `Shift + b`
  - Italic: `Shift + i`
- Decoupled `MindMapController` from `SvgRenderer` for better architectural separation.
- Updated dependencies to latest versions (`chore/update-dependencies`).

### Chore

- Integrated End-to-End (E2E) tests into `turbo:ci` checks.
- Updated CI/CD workflows to support Playwright browser installation.

## [0.1.13] - 2026-02-05

### Fixed

- Image nodes now persist their original dimensions, fixing excessive vertical spacing and layout issues.
- Corrected layout logic for folded nodes to prevent child nodes from affecting parent height calculations.

## [0.1.2] - 2026-01-29

### Fixed

- Restored v0.1.0 sizing logic in `SvgRenderer` to fix node layout/overlap issues ("broken/collapsed nodes").
- Corrected label in Command Palette: `🗑️ 削除 (Delete)` → `🗑️ Delete`.

### Chore

- Added `tests/presentation/LayoutConsistency.test.ts` to prevent layout regressions.

## [0.1.1] - 2026-01-28

### Added

- Node icon support (Check, Star, Warning, etc.).
- Command Palette (`m` key) for icon selection and node searching.
- Exposed icon update support in public API `Kakidash.updateNode`.
- Consistent icon resource management via `presentation/resources/Icons.ts`.

### Changed

- Refined Command Palette item styles (removed bold).
- Updated Software Architecture and README documentation to include icon features.

### Fixed

- Layout inconsistencies and width calculation for nodes with icons in `SvgRenderer`.
- Rendering crash when icon images failed to load.

## [0.1.0] - 2026-01-25

### Added

- Automated version-up workflow and project rules.
- Software architecture documentation with Mermaid diagrams.
- Pnpm and Turbo integration for build optimization and improved developer experience.
- New `IdGenerator` interface and `CryptoIdGenerator` implementation in the Infrastructure layer for cleaner architecture.
- Zoom reset functionality and enhanced shortcut key configurations.
- Custom style inheritance for border and connection lines.
- Detailed TSDoc comments for styling-related APIs.

### Changed

- Reorganized directory structure into separate `domain`, `application`, `presentation`, and `infrastructure` layers.
- Migrated from `npm` to `pnpm`.
- Enhanced `Kakidash` constructor to accept optional parameters like `maxNodeWidth` and `customStyles`.

### Fixed

- Double paste issue by removing redundant shortcut handling.
- Zooom reset view centering logic.
- Node background color issues in dark mode when embedded in VSCode.
- Vertical text rendering issue when `maxWidth` is applied.
- Refined fold logic for leaf nodes to prevent accidental folding.
