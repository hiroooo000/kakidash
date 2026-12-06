# Kakidash Software Architecture Design

## 1. Architecture Overview

Kakidash is designed based on **Clean Architecture** principles to enhance maintainability, testability, and extensibility.
Following the dependency rule, outer layers (Presentation, Infrastructure) depend on inner layers (Domain, Application).

### 1.1 Dependency Graph (Layers)

```mermaid
graph TD
    subgraph Presentation ["Presentation Layer"]
        Controller[MindMapController]
        Interaction[InteractionOrchestrator & Handlers]
        Command[CommandPalette]
        CmdBus[CommandBus]
        View[SvgRenderer]
        ImgStore[ImageStore]
    end

    subgraph Features ["Features"]
        subgraph Core ["Core Feature"]
            Service[MindMapService]
            DomainEntities[MindMap / Node]
        end

        subgraph Theme ["Theme Feature"]
            ThemeReg[ThemeRegistry]
            StyleEd[StyleEditor]
            ThemeDef[ThemeDefinition]
        end

        subgraph Export ["Export/Import Feature"]
            Importers[XMindImporter]
            Exporters[Image/Markdown Exporter]
            FileIO[FileIOService]
        end
    end

    subgraph Shared ["Shared Kernel"]
        Kernel[IdGenerator / FileHandler]
        Infra[CryptoIdGenerator / EventEmitter]
    end

    %% Dependencies
    Presentation --> Core
    Presentation --> Theme
    Presentation --> Export
    
    %% Feature Inter-dependencies
    Theme --> Core
    Export --> Core

    %% Cross-cutting
    Core --> Shared
    Theme --> Shared
    Export --> Shared
    Presentation --> Shared

    %% Specific wiring
    Controller --> Service
    Controller --> ThemeService
    Controller --> FileIO

    ThemeService --> ThemeReg
    FileIO --> Exporters
    FileIO --> Importers
```

### 1.2 Module/Class Dependency Diagram

This diagram shows concrete relations between major classes.

```mermaid
classDiagram
    direction TB

    namespace Presentation {
        class MindMapController
        class ViewportService
        class NavigationService
        class LayoutEngine
        class InteractionOrchestrator
        class KeyboardShortcutHandler
        class ZoomPanHandler
        class DragDropHandler
        class CommandBus
        class SvgRenderer
        class CommandPalette
    }

    namespace Features_Core {
        class MindMapService
        class MindMap
        class Node
        class NodePresentationData
        class HistoryManager
    }

    namespace Features_Theme {
        class ThemeRegistry
        class StyleEditor
        class MindMapStyles
    }

    namespace Features_Export {
        class FileIOService
        class XMindImporter
        class ImageExporter
        class MarkdownExporter
        class ImageStore
        class ImageProcessingService
    }

    namespace Shared_Kernel {
        class IdGenerator
        class CryptoIdGenerator
        class EventEmitter
    }

    %% Relationships
    MindMapController --> MindMapService : delegates
    MindMapController --> ThemeService : delegates
    MindMapController --> FileIOService : delegates
    MindMapController --> ViewportService : manages viewport
    MindMapController --> NavigationService : handles navigation
    MindMapController --> LayoutEngine : calculates layout
    MindMapController --> SvgRenderer : renders
    MindMapController --> ImageStore : manages binaries
    MindMapController --> ImageProcessingService : generates thumbnails
    
    ThemeService --> ThemeRegistry : uses
    ThemeService --> MindMapStyles : edits

    FileIOService --> ImageExporter : triggers
    FileIOService --> MarkdownExporter : triggers
    FileIOService --> XMindImporter : triggers
    
    MindMapService --> MindMap : manages
    MindMapService --> HistoryManager : uses
    MindMapService --> IdGenerator : uses

    MindMap *-- Node : root
    Node *-- Node : children
    Node *-- NodePresentationData : presentation

    SvgRenderer ..> MindMap : reads
    SvgRenderer ..> ImageStore : fetches original images
    StyleEditor ..> MindMapStyles : edits
    
    CryptoIdGenerator ..|> IdGenerator : implements
```

## 2. Directory Structure

The source code is organized into directories based on layer responsibilities.

```
src/
├── features/         # Vertical slices by feature (Package by Feature)
│   ├── core/         # Core domain capability
│   │   ├── domain/       # MindMap, Node, Core Interfaces
│   │   └── application/  # MindMapService, HistoryManager
│   ├── theme/        # Theme & Styling capability
│   │   ├── domain/       # Theme Definition
│   │   ├── components/   # StyleEditor
│   │   ├── registry/     # ThemeRegistry
│   │   └── resources/    # Presets
│   └── io/               # Export/Import capability
│       ├── FileIOService
│       ├── ImageExporter
│       ├── MarkdownExporter
│       └── XMindImporter
├── shared/           # Shared Kernel
│   ├── kernel/       # Pure utilities (IdGenerator, FileHandler, NotificationHandler)
│   ├── i18n/         # Localized message catalog (messages)
│   └── infrastructure/ # Shared infrastructure (CryptoIdGenerator, EventEmitter)
├── presentation/     # Application-wide UI integration
│   ├── components/   # Shared UI components (Renderer, CommandPalette)
│   ├── layout/       # Layout calculation engine (LayoutEngine)
│   ├── commands/     # CommandBus control and definitions (CommandBus, Command)
│   └── logic/        # Global orchestration (MindMapController, InteractionOrchestrator)
│       └── handlers/ # Segregated input event handlers
├── infrastructure/   # Layered infrastructure implementations (if needed)
└── index.ts          # Entry point (Dependency Injection)
```

## 3. Layer Details

### 3.1 Features (`src/features`)

Modules sliced vertically by feature.

#### Core Feature (`src/features/core`)
Contains the core domain and application logic of the Mind Map.
- **Domain**: `MindMap`, `Node` Entities, `MindMapData` and `NodePresentationData` Interfaces (Strict separation of Domain and View state).
- **Application**: `MindMapService` (Use Cases including bulk operations), `HistoryService` / `HistoryManager` (Bounded undo/redo history management, defaulting to `100` states and configurable via `KakidashOptions.maxHistorySize`).

#### Theme Feature (`src/features/theme`)
Functionality related to styling and theme management.
- **Domain**: `ThemeDefinition API`, `MindMapStyles`, `StyleAction`.
- **Components**: `StyleEditor`.
- **Registry**: `ThemeRegistry` (Theme application management).
- **Presentation**: `ThemeService` (Manages global and custom themes logic, decoupled from main controller).

#### Export/Import Feature (`src/features/io`)
Input/Output functionality with external formats.
- `FileIOService`: High-level interface handling UI-related flow (confirms, triggers internal exporters/importers).
- `XMindImporter`: Import XMind files.
- `ImageExporter`: SVG/PNG export.
- `MarkdownExporter`: Markdown export.

### 3.2 Shared Kernel (`src/shared`)

Common components referenced by all features.
- **Kernel**: `IdGenerator` (Interface), `FileHandler` (Interface), `NotificationHandler` (Interface).
- **i18n**: `messages` (`getMessage` for `'en' | 'ja'`).
- **Infrastructure**: `CryptoIdGenerator` (Impl), `TypedEventEmitter` (Impl).

### 3.3 Presentation Layer (`src/presentation`)

Integrates features and provides the user interface.
- **MindMapController**: Main controller orchestrating features. Manages selection state (single/multi), holds and reuses a `LayoutEngine` instance across renders, and delegates specialized functionalities to the following services:
  - **ThemeService**: Extracts logic for layout themes, global styling overrides, and persisting current states.
  - **FileIOService**: Extracts export/import features to separate DOM interaction handling (file popups, confirmations).
  - **ViewportService**: Handles viewport control such as zoom, pan, animation loop, and finding the visible node closest to the viewport center from cached layout coordinates.
  - **NavigationService**: Handles navigation logic between nodes based on direction.
- **ViewportService**: Handles viewport control such as zoom, pan, animation loop, and finding the visible node closest to the viewport center from cached layout coordinates.
- **NavigationService**: Handles navigation logic between nodes based on direction.
- **ImageStore**: Component that manages original high-resolution image data in memory. Separates binary data from the model to prevent JSON bloat.
- **ImageProcessingService**: Handles client-side image resizing and thumbnail generation.
- **CommandBus**: Central message bus that receives commands (Actions) generated by various inputs or programmatic actions, and routes them to listeners for execution. This achieves loose coupling between components.
- **InteractionOrchestrator & Handlers**: Processes user inputs and routes them to the command bus.
  - `InteractionOrchestrator`: Manages DOM event listeners, focus control, and the overall lifecycle of input processing.
  - Handlers (`KeyboardShortcutHandler`, `ZoomPanHandler`, `DragDropHandler`): Interpret DOM events, generate `Command` objects for logical behaviors (e.g., zoom, node move), and dispatch them to the `CommandBus`.
- **LayoutEngine**: Calculates layout coordinates (X, Y) and connection paths for each node based on the MindMap tree structure, and generates a `LayoutResult`.
- **Components**:
  - **SvgRenderer**: Responsible for rendering the mind map using SVG and HTML. It uses layout data calculated by `LayoutEngine`. Implements **Differential Rendering** for high performance:
    - **DOM & SVG Caching**: Uses `nodeElementMap`, `nodeRenderCache`, `toggleButtonMap`, and `connectionElementMap` to cache node DOM elements, fold toggle buttons, and SVG `<path>` elements for O(1) lookup and reuse.
    - **Delta Updates**: `renderFromLayout()` updates node positions, content, styles, fold buttons, and connection paths in place while pruning only removed or folded elements; selection changes (`updateSelection()`) only modify the styles/attributes of affected elements without layout recalculation.
  - **CommandPalette**: Command user interface.
  - **ModalNotificationHandler**: Built-in non-blocking confirmation modal and toast notification UI implementing `NotificationHandler`.

## 4. Major Processing Sequence

### 4.1 Node Addition Flow

This diagram illustrates the interaction between layers when a user adds a node.

```mermaid
sequenceDiagram
    participant User
    participant DOM as Browser DOM
    participant Orch as Presentation/InteractionOrchestrator
    participant Handler as Presentation/KeyboardShortcutHandler
    participant Bus as Presentation/CommandBus
    participant Controller as Presentation/MindMapController
    participant Service as Core/MindMapService
    participant IdGen as Shared/IdGenerator
    participant Entity as Core/MindMap
    participant Layout as Presentation/LayoutEngine
    participant Renderer as Presentation/SvgRenderer

    User->>DOM: Press 'Tab' (Add Child Node)
    DOM->>Orch: keydown event
    activate Orch
    Orch->>Handler: handleEvent(e)
    activate Handler
    Handler->>Bus: emit('addNode', { parentId })
    deactivate Handler
    deactivate Orch

    Bus->>Controller: trigger 'addNode' listener
    activate Controller

    Controller->>Service: addNode(parentId, "New Topic")
    activate Service

    Service->>IdGen: generate()
    IdGen-->>Service: uuid

    Service->>Entity: new Node(uuid, ...)
    Service->>Entity: parent.addChild(newNode)

    Service-->>Controller: newNode
    deactivate Service

    Controller->>Layout: calculate(mindMap.root)
    Layout-->>Controller: layoutResult
    Controller->>Renderer: renderFromLayout(layoutResult, mindMap)
    Controller-->>User: Update View
    deactivate Controller
```

### 4.2 Undo/Redo Flow

This diagram illustrates the history management and state restoration flow using the Memento pattern.

```mermaid
sequenceDiagram
    participant User
    participant Controller as Presentation/MindMapController
    participant Service as Core/MindMapService
    participant History as Core/HistoryManager
    participant Entity as Core/MindMap

    User->>Controller: undo()
    activate Controller

    Controller->>Service: undo()
    activate Service

    Service->>History: undo(currentState)
    History-->>Service: previousState

    alt previousState exists
        Service->>Service: importData(previousState)
        Service-->>Controller: true
    else
        Service-->>Controller: false
    end
    deactivate Service

    opt if true
        Controller->>Controller: render()
        Controller-->>User: Update View
    end
    deactivate Controller
```

### 4.3 Node Move Flow (Drag & Drop)

This diagram shows the validation and execution flow when moving a node.

```mermaid
sequenceDiagram
    participant User
    participant DOM as Browser DOM
    participant Orch as Presentation/InteractionOrchestrator
    participant Handler as Presentation/DragDropHandler
    participant Bus as Presentation/CommandBus
    participant Controller as Presentation/MindMapController
    participant Service as Core/MindMapService
    participant Entity as Core/MindMap

    User->>DOM: Drag & Drop Node (Pointer/Touch)
    DOM->>Orch: pointer events (pointerdown, pointermove, pointerup)
    activate Orch
    Orch->>Handler: handleEvent(e)
    activate Handler
    Handler->>Bus: emit('dropNode', { draggedId, targetId, position })
    deactivate Handler
    deactivate Orch

    Bus->>Controller: trigger 'dropNode' listener
    activate Controller

    Controller->>Service: moveNode(draggedId, targetId, side)
    activate Service

    Service->>Entity: findNode(draggedId), findNode(targetId)

    alt Validation Failed (Cycle / Root Move)
        Entity-->>Service: false (from moveNode checks)
        Service-->>Controller: false
    else Validation Passed
        Service->>Service: saveState()
        Service->>Entity: moveNode(draggedId, targetId)
        Entity->>Entity: remove from old parent
        Entity->>Entity: add to new parent
        Service-->>Controller: true
    end
    deactivate Service

    opt if true
        Controller->>Controller: render()
        Controller-->>User: Update View
    end
    deactivate Controller
```

### 4.4 Search and Command Palette Flow

Flow when a user performs a search.

```mermaid
sequenceDiagram
    participant User
    participant DOM as Browser DOM
    participant Orch as Presentation/InteractionOrchestrator
    participant Handler as Presentation/KeyboardShortcutHandler
    participant Bus as Presentation/CommandBus
    participant Controller as Presentation/MindMapController
    participant Palette as Presentation/CommandPalette
    participant Service as Core/MindMapService

    User->>DOM: Press 'm' key
    DOM->>Orch: keydown event
    activate Orch
    Orch->>Handler: handleEvent(e)
    activate Handler
    Handler->>Bus: emit('toggleCommandPalette')
    deactivate Handler
    deactivate Orch
    
    Bus->>Controller: trigger 'toggleCommandPalette' listener
    activate Controller
    Controller->>Palette: toggle()
    deactivate Controller

    User->>Palette: Input "query"
    activate Palette
    Palette-->>Controller: onInput("query")
    activate Controller

    Controller->>Service: searchNodes("query")
    activate Service
    Service-->>Controller: Node[] results
    deactivate Service

    Controller->>Palette: setResults(results)
    deactivate Controller
    deactivate Palette

    User->>Palette: Select Result
    activate Palette
    Palette-->>Controller: onSelect(nodeId)
    deactivate Palette
    activate Controller

    Controller->>Controller: selectNode(nodeId)
    Controller->>Controller: ensureNodeVisible(nodeId)
    Controller-->>User: Focus Node
    deactivate Controller
```

### 4.5 Selection Update Flow (Optimized Path)

This diagram shows the fast-path selection update that avoids a full re-render.

```mermaid
sequenceDiagram
    participant User
    participant DOM as Browser DOM
    participant Orch as Presentation/InteractionOrchestrator
    participant Bus as Presentation/CommandBus
    participant Controller as Presentation/MindMapController
    participant Renderer as Presentation/SvgRenderer

    User->>DOM: Shift + Click Node (Multi Selection)
    DOM->>Orch: click event (shiftKey=true)
    activate Orch
    Note over Orch: Extract nodeId from DOM
    Orch->>Bus: dispatch({ type: 'selectNode', nodeId, extendSelection: true })
    deactivate Orch
    
    Bus->>Controller: trigger 'selectNode' listener
    activate Controller

    Controller->>Controller: selectNode(nodeId, true)
    Note over Controller: Update internal selectedNodeIds (Set)
    
    Controller->>Renderer: updateSelection(selectedNodeIds)
    activate Renderer
    Note over Renderer: Use nodeElementMap & previousSelectedIds
    deactivate Renderer

    Controller-->>User: High-performance visual feedback (O(1))
    deactivate Controller
```

### 4.6 Clipboard Processing (Paste) Flow

Flow for pasting images and text (internal/external) using the browser's native `paste` event.

```mermaid
sequenceDiagram
    participant User
    participant DOM as Browser DOM
    participant Orch as Presentation/InteractionOrchestrator
    participant Handler as Presentation/KeyboardShortcutHandler
    participant Bus as Presentation/CommandBus
    participant Controller as Presentation/MindMapController
    participant ClipSvc as Features_Core/ClipboardService

    User->>DOM: Press 'Ctrl+V' (Paste)
    DOM->>Handler: keydown ('v', ctrl=true)
    Handler->>Handler: Check if standard paste shortcut
    Note over Handler: Do NOT call preventDefault, return to delegate

    DOM->>Orch: paste event
    activate Orch
    Orch->>DOM: clipboardData.getData('text/plain') or items
    
    alt image exists
        Orch->>Bus: dispatch({ type: 'pasteImage', ... })
    else text exists
        Orch->>Bus: dispatch({ type: 'pasteNode', parentId, text })
    end
    deactivate Orch

    Bus->>Controller: trigger 'pasteNode' listener
    activate Controller
    Controller->>ClipSvc: createPastedNodes(parentId, text)
    activate ClipSvc
    ClipSvc->>ClipSvc: Compare 'text' with internal clipboard
    
    alt text matches internal
        ClipSvc-->>Controller: Node[] (cloned internal tree)
    else text is external
        ClipSvc-->>Controller: Node[] (newly created text node)
    end
    deactivate ClipSvc

    Controller->>Controller: render()
    Controller-->>User: Update View
    deactivate Controller
```

### 4.7 Image Paste and Persistence Flow (Hybrid Storage)

Flow for handling image pastes by separating thumbnails (inside JSON) and original data (external).

```mermaid
sequenceDiagram
    participant User
    participant Controller as Presentation/MindMapController
    participant Proc as Presentation/ImageProcessingService
    participant Store as Presentation/ImageStore
    participant Service as Core/MindMapService
    participant Host as VSCode Extension (Host)

    User->>Controller: Paste Image
    Controller->>Proc: generateThumbnail(originalData)
    Proc-->>Controller: thumbnailData, width, height
    
    Controller->>Store: addImage(imageRef, originalData)
    Note over Store: Keep original in memory
    
    Controller->>Service: addImageNode(thumbnail, imageRef, size)
    Note over Service: JSON stores only ref ID and thumbnail
    
    Controller->>Controller: render()
    
    Note over User, Host: During Save
    Host->>Controller: getData()
    Controller-->>Host: MindMapData (JSON)
    Host->>Controller: getImages()
    Controller-->>Host: Map<imageRef, originalData>
    Note over Host: Write separately to sidecar folder
```

### 4.8 Image Garbage Collection Flow

Flow for removing unused images from memory and the file system.

```mermaid
sequenceDiagram
    participant Controller as Presentation/MindMapController
    participant Store as Presentation/ImageStore
    participant Service as Core/MindMapService
    participant Host as VSCode Extension (Host)

    Controller->>Service: getAllActiveImageRefs()
    Service-->>Controller: string[]
    
    Controller->>Store: removeOrphanedImages(activeRefs)
    Note over Store: Remove from memory
    
    Note over Controller, Host: During Save
    Host->>Controller: getImages()
    Controller-->>Host: Map of currently used images
    Note over Host: Sync sidecar folder (delete removed images)
```

## 5. Entry Point and DI (`src/index.ts`)
... (Omitted) ...

## 6. Key Design Principles

- **Dependency Inversion Principle (DIP)**:
  - High-level modules (Service) do not depend on low-level modules (Infrastructure) but on abstractions (Interfaces) (e.g., `IdGenerator`).
- **Single Responsibility Principle (SRP)**:
  - Each class has a single responsibility (e.g., `MindMapService` for logic, `SvgRenderer` for rendering).
- **DRY (Don't Repeat Yourself)**:
  - Extraction of common logic (e.g., ID generation, style definitions).
- **Type Safety**:
  - Ensuring compile-time safety by eliminating `any` types and using strict type definitions.
