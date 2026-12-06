[日本語](./README.ja.md)

# kakidash

Mindmap Typescript / Javascript Library.

## Concept

**"Dash through your thoughts"**

Kakidash's mission is to **maximize output speed**.
It is designed to capture every fleeing thought and vast idea without bottlenecks.
Master the shortcuts and expand your mind map at the speed of thought.

## Features

- **Mindmap Creation**: Add nodes, manipulate siblings and child nodes.
- **Layouts**: Standard (Standard/Both), Left aligned (Left), Right aligned (Right).
- **Styling**:
  - Font size adjustment.
  - Bold (`Bold`), Italic (`Italic`), Strikethrough (`Strikethrough`).
  - Color changes via palette (Style Editor).
  - **Themes**: Switch between multiple built-in themes (Default, Simple, Colorful, Dark).
  - **Icon Settings**: Add/Remove flat icons and numeric icons (0-9) via Command Palette (`m` key).
- **Interaction**:
  - Drag and drop for node movement and reordering (Supports Mouse & Touch on Mobile).
  - Keyboard shortcuts for rapid operation.
  - **Help Modal**: Accessible via the "?" icon in the toolbar, allowing you to check icon meanings and shortcuts.
  - **Multi-selection**: Shift + Click or Shift + Arrow Keys to select multiple nodes.
  - **Bulk Operations**: Delete, Copy, Cut, Paste, and Styling apply to all selected nodes.
  - Zoom, Pan (Screen navigation).
- **Image Support**: Paste images from the clipboard.
- **Auto Link**: Automatically detects URLs in node text and converts them to clickable links.
- **Import/Export**:
  - Save and load data in JSON format.
  - Import from XMind files (.xmind).
  - **Image Export**: Export mind map as PNG or SVG image (Command Palette > Export).
  - **Markdown Export**: Export mind map as a Markdown file (Command Palette > Export > Markdown).
- **For Developers**:
  - TypeScript support.
  - Read-only mode.
  - Event system.

## Installation

```bash
pnpm add kakidash
```

## Usage

### 1. HTML Preparation

Prepare a container element (e.g., `div`) to display `kakidash`.
**Important**: You MUST specify `width` and `height` for the container via CSS.

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Kakidash Demo</title>
    <style>
      /* Container size is required */
      #mindmap-container {
        width: 100vw;
        height: 100vh;
        border: 1px solid #ccc;
        margin: 0;
        padding: 0;
        overflow: hidden; /* Prevent scrolling within container */
      }
      body {
        margin: 0;
      }
    </style>
  </head>
  <body>
    <div id="mindmap-container"></div>
    <!-- Script Injection Here -->
  </body>
</html>
```

### 2. Loading and Initialization

#### A. NPM Project (Vite / Webpack etc.)

```bash
pnpm add kakidash
```

```typescript
import { Kakidash } from 'kakidash';

// Get container
const container = document.getElementById('mindmap-container');

// Instantiate with optional configuration
const kakidash = new Kakidash(container, {
    locale: 'en', // Optional: 'en' | 'ja' (Default: 'en')
    maxNodeWidth: 200, // Optional: Maximum width for nodes
    customStyles: {    // Optional: Initial custom styles
        rootNode: { border: '2px solid red' }
    },
    disabledCommandPaletteFeatures: ['import'], // Optional: Disable specific features
    //getImage: (ref) => myImageMap[ref] // Optional: Callback to fetch original images for zooming
});

// Add initial data or nodes if needed
kakidash.addNode(kakidash.getRootId(), 'Hello World');
```

### 3. Theme Selection

You can switch themes dynamically:

```typescript
kakidash.setTheme('dark'); // 'default', 'simple', 'colorful', 'dark'
```

#### B. Browser Direct Import (Script Tag / CDN)

Use the built `umd` file. The library will be exposed under the global variable `window.kakidash`.

```html
<!-- Load local built file -->
<script src="./dist/kakidash.umd.js"></script>

<!-- Or via CDN (e.g. unpkg) once published -->
<!-- <script src="https://unpkg.com/kakidash/dist/kakidash.umd.js"></script> -->

<script>
    // In UMD build, classes are exported under window.kakidash object
    const { Kakidash } = window.kakidash;

    // Initialize
    const container = document.getElementById('mindmap-container');
    const kakidash = new Kakidash(container);

    console.log('Kakidash initialized:', kakidash);
</script>
````

## Custom Styling

You can define custom styles using `updateGlobalStyles`. These settings are persisted and applied whenever the theme is `'custom'`.

```javascript
// 1. Apply custom styles (Can be done anytime)
// These settings are saved internally.
kakidash.updateGlobalStyles({
  // Root node style
  rootNode: {
    border: '4px solid gold',
    background: '#ffeeee',
    color: '#333', // Font color
  },

  // Child nodes style
  childNode: {
    border: '2px dashed blue',
    background: 'white',
    color: '#555', // Font color
  },

  // Connection line color
  connection: {
    color: 'orange',
  },

  // Entire canvas background
  canvas: {
    background: '#fafafa', // Use 'transparent' for transparency
  },
});

// 2. Activate the custom theme to see your changes
kakidash.setTheme('custom');
```

### Supported Properties

All values accept standard CSS strings.

| Object                  | Property     | Description           | Example                                           |
| ----------------------- | ------------ | --------------------- | ------------------------------------------------- |
| `rootNode`, `childNode` | `border`     | Node border           | `'2px solid red'`, `'none'`                       |
|                         | `background` | Node background       | `'#ffffff'`, `'rgba(0,0,0,0.5)'`, `'transparent'` |
|                         | `color`      | Text color            | `'#333'`, `'black'`                               |
| `connection`            | `color`      | Connection line color | `'#ccc'`, `'orange'`                              |
| `canvas`                | `background` | Canvas background     | `'#f0f0f0'`, `'transparent'`                      |

## API Reference

### Methods

- **`new Kakidash(container: HTMLElement, options?: KakidashOptions)`**: Creates a new instance.
  - `options.locale`: Language for the help modal, notifications, and dialogs ('en' | 'ja').
  - `options.shortcuts`: Custom keyboard shortcuts.
  - `options.maxNodeWidth`: Maximum width for text nodes in pixels (Default: `300`, `-1` for unlimited).
  - `options.customStyles`: Initial custom styles.
  - `options.fileHandler`: Optional handler to override browser file import/export APIs.
  - `options.notificationHandler`: Optional handler (`{ notify?, confirm? }`) to override built-in non-blocking toast notifications and confirmation modals.
  - `options.disabledCommandPaletteFeatures`: Features to disable in the command palette ('search' | 'icon' | 'import' | 'export').
  - `options.maxHistorySize`: Maximum number of undo/redo history states to retain (Default: `100`, `0` to disable undo history).
- **`kakidash.addNode(parentId, topic)`**: Adds a new child node to the specified parent node.
- **`kakidash.getData()`**: Retrieves current mindmap data as a JSON object.
- **`kakidash.loadData(data)`**: Loads JSON data and renders the mindmap. Supports legacy format with embedded images.
- **`kakidash.getImages()`**: Retrieves all original high-resolution images currently in memory.
- **`kakidash.gcImages()`**: Cleans up unused images from memory.
- **`kakidash.updateGlobalStyles(styles)`**: Updates global styles (only active when theme is 'custom').
- **`kakidash.updateLayout(mode)`**: Changes layout mode ('Standard', 'Left', 'Right').
- **`kakidash.setReadOnly(boolean)`**: Toggles read-only mode.
- **`kakidash.setMaxNodeWidth(width: number)`**: Sets main node width (-1 for unlimited).
- **`kakidash.getMaxNodeWidth()`**: Gets current max node width.
- **`kakidash.undo()`**: Undo the last change.
- **`kakidash.redo()`**: Redo the last undone change.
- **`kakidash.toggleFold(nodeId)`**: Toggle fold state of a node.
- **`kakidash.getSelectedNodeId()`**: Get the ID of the currently selected node.
- **`kakidash.setSelectedNodeId(nodeId)`**: Selects a node by its ID.
- **`kakidash.registerCommand(command)`**: Registers a custom command to the command palette.
  - `command.id`: Unique ID for the command.
  - `command.topic`: Display name in the palette.
  - `command.execute`: Callback function `(selectedNodeId: string | null) => void`.
- **`kakidash.updateNode(nodeId, { topic?, style?, icon? })`**: Updates a node property. `icon` accepts an icon ID (e.g., 'check').
- **`kakidash.on(event, listener)`**: Register an event listener.
- **`kakidash.off(event, listener)`**: Remove an event listener.

### Events

| Event Name     | Payload                                                      | Description                        |
| -------------- | ------------------------------------------------------------ | ---------------------------------- |
| `node:select`  | `string \| null`                                             | Fired when a node is selected.     |
| `node:add`     | `{ id: string; topic: string }`                              | Fired when a new node is added.    |
| `node:remove`  | `string`                                                     | Fired when a node is removed.      |
| `node:update`  | `{ id: string; topic?: string; icon?: string }`              | Fired when a node is updated.      |
| `node:move`    | `{ nodeId: string; newParentId: string; position?: string }` | Fired when a node is moved.        |
| `model:load`   | `MindMapData`                                                | Fired when data is loaded.         |
| `model:change` | `void`                                                       | Fired when the data model changes. |
| `notification` | `{ message: string; type: 'info' \| 'warning' \| 'error' }` | Fired when a user-facing notification is triggered. |

```typescript
kakidash.on('node:select', (nodeId) => {
  console.log('Selected:', nodeId);
});
```

## Configuration

### Custom Shortcuts

You can customize keyboard shortcuts by passing an option to the constructor.

```typescript
const kakidash = new Kakidash(container, {
  shortcuts: {
    // Override 'addChild' to Ctrl+N
    addChild: [{ key: 'n', ctrlKey: true }],
  },
});
```

### Default Shortcuts Configuration (JSON)

Here is the complete default configuration. You can partially override these keys.

```json
{
  "navUp": [{ "key": "ArrowUp" }, { "key": "k" }],
  "navDown": [{ "key": "ArrowDown" }, { "key": "j" }],
  "navLeft": [{ "key": "ArrowLeft" }, { "key": "h" }],
  "navRight": [{ "key": "ArrowRight" }, { "key": "l" }],
  "addChild": [{ "key": "Tab" }, { "key": "a" }],
  "insertParent": [
    { "key": "Tab", "shiftKey": true },
    { "key": "a", "shiftKey": true }
  ],
  "addSibling": [{ "key": "Enter" }],
  "addSiblingBefore": [{ "key": "Enter", "shiftKey": true }],
  "deleteNode": [{ "key": "Delete" }, { "key": "Backspace" }],
  "beginEdit": [{ "key": "i" }, { "key": " " }, { "key": "F2" }],
  "copy": [
    { "key": "c", "ctrlKey": true },
    { "key": "c", "metaKey": true }
  ],
  "paste": [
    { "key": "v", "ctrlKey": true },
    { "key": "v", "metaKey": true }
  ],
  "cut": [
    { "key": "x", "ctrlKey": true },
    { "key": "x", "metaKey": true }
  ],
  "undo": [
    { "key": "z", "ctrlKey": true },
    { "key": "z", "metaKey": true }
  ],
  "redo": [
    { "key": "Z", "ctrlKey": true, "shiftKey": true },
    { "key": "Z", "metaKey": true, "shiftKey": true },
    { "key": "y", "ctrlKey": true },
    { "key": "y", "metaKey": true }
  ],
  "bold": [{ "key": "b", "shiftKey": true }],
  "italic": [{ "key": "i", "shiftKey": true }],
  "increaseFontSize": [{ "key": ">", "shiftKey": true }, { "key": "." }],
  "decreaseFontSize": [{ "key": "<", "shiftKey": true }, { "key": "," }],
  "zoomIn": [{ "key": "[" }],
  "zoomOut": [{ "key": "]" }],
  "resetZoom": [{ "key": ":" }],
  "toggleFold": [{ "key": "f" }],
  "selectColor1": [{ "key": "1" }],
  "selectColor2": [{ "key": "2" }],
  "selectColor3": [{ "key": "3" }],
  "selectColor4": [{ "key": "4" }],
  "selectColor5": [{ "key": "5" }],
  "selectColor6": [{ "key": "6" }],
  "selectColor7": [{ "key": "7" }],
  "openCommandPalette": [{ "key": "m" }]
}
```

## Shortcuts

### General

| Key                                 | Description                                       |
| ----------------------------------- | ------------------------------------------------- |
| `m`                                 | Command Palette (Search / Icons)                  |
| `Arrow Keys`                        | Navigate between nodes                            |
| `Shift + Arrow Keys`                | Select range of nodes                             |
| `h` / `j` / `k` / `l`               | Navigate between nodes (Vim-style)                |
| `F2` / `DblClick` / `Space` / `i`   | Start editing node (Space triggers zoom if image) |
| `Enter`                             | Add sibling node (below)                          |
| `Shift + Enter`                     | Add sibling node (above)                          |
| `Tab` / `a`                         | Add child node                                    |
| `Shift + Tab` / `Shift + a`         | Insert parent node                                |
| `Delete` / `Backspace`              | Delete node                                       |
| `Ctrl/Cmd + z`                      | Undo                                              |
| `Ctrl/Cmd + Shift + z` / `Ctrl + y` | Redo                                              |
| `Ctrl/Cmd + C`                      | Copy                                              |
| `Ctrl/Cmd + X`                      | Cut                                               |
| `Ctrl/Cmd + V`                      | Paste (Images supported)                          |
| `Drag` (Canvas)                     | Pan screen                                        |
| `Wheel`                             | Vertical scroll (Pan)                             |
| `Shift + Wheel`                     | Horizontal scroll (Pan)                           |
| `Ctrl/Cmd + Wheel`                  | Zoom in/out                                       |
| `[`                                 | Canvas Zoom In                                    |
| `]`                                 | Canvas Zoom Out                                   |
| `:`                                 | Reset Zoom                                        |
| Click `+/-` / `f`                   | Toggle node folding                               |

### Editing (Text Input)

| Key             | Description  |
| --------------- | ------------ |
| `Enter`         | Confirm edit |
| `Shift + Enter` | New line     |
| `Esc`           | Cancel edit  |

### Styling (Since selection)

| Key                         | Description                       |
| --------------------------- | --------------------------------- |
| `Shift + b`                 | Toggle Bold                       |
| `Shift + i`                 | Toggle Italic                     |
| `Shift + x`                 | Toggle Strikethrough              |
| `Shift + . (>)` / `.`       | Increase font size                |
| `Shift + , (<)` / `,`       | Decrease font size                |
| `Shift + Alt + ArrowLeft / Right` | Adjust node width                 |
| `1` - `7`                   | Change node color (Palette order) |

## Custom Commands

You can extend the command palette with your own functions using `registerCommand`.

```typescript
board.registerCommand({
    id: 'rocket-launch',
    topic: '🚀 Rocket Launch',
    execute: (selectedNodeId) => {
        console.log('Action on node:', selectedNodeId);
        // Your logic here
        if (selectedNodeId) {
            board.updateNodeTopic(selectedNodeId, '🚀 LAUNCHED!');
        }
    }
});
```

Registered commands will appear in the Command Palette (default key: `m`). Clicking or pressing Enter on the item will execute the handler.

## Image Management (Hybrid Storage)

Kakidash uses a hybrid storage approach to handle large images efficiently. 
- **Thumbnails**: Small, low-resolution versions are stored directly in the JSON data.
- **Originals**: High-resolution versions are kept in a separate memory store (`ImageStore`) and should be persisted by the host application (e.g., in a sidecar folder).

### Example: VSCode Extension Integration

```typescript
// 1. Saving
const data = kakidash.getData(); // JSON without large images
const images = kakidash.getImages(); // Map of { imageRef: base64Data }

// Save 'data' to .kaki file and 'images' to .kaki_images/ folder
saveToDisk(data, images);

// 2. Loading
const { data, images } = loadFromDisk();
kakidash.loadData(data); // Library handles migration if old format
// Images should be provided via the getImage callback in constructor
```

## Data Format (JSON)

For the complete JSON schema and field specification used by `getData()` and `loadData()`, please refer to:

- [JSON Data Specification](./docs/JSON_DATA_SPEC.md)
- [JSON Schema (`kakidash.schema.json`)](./docs/schema/kakidash.schema.json)

## Architecture

For details on the software architecture and internal module dependencies, please refer to:

- [Software Architecture Design](./docs/SOFTWARE_ARCHITECTURE.md)

## Development

### Setup

```bash
pnpm install
```

### Dev Server

```bash
pnpm dev
```

### Type Check

```bash
pnpm typecheck
# or with turbo
pnpm turbo typecheck
```

### Build

```bash
pnpm build
# or with turbo
pnpm turbo build
```

### Test

```bash
pnpm test
# or with turbo
pnpm turbo test
```

### E2E Test (Playwright)

```bash
pnpm test:e2e
# or with turbo
pnpm turbo run test:e2e
```

> [!NOTE]
> Running E2E tests requires browsers and system dependencies to be installed. If you run them for the first time or encounter dependency errors, run the following command:
> `npx playwright install --with-deps`

### Lint

```bash
pnpm lint
# or with turbo
pnpm turbo lint
```

### Documentation

Generate API documentation using TypeDoc:

```bash
pnpm docs
```

The documentation will be generated in `docs/` directory.

### Run All Checks

Run type checking, build, tests, linting, and documentation generation in parallel:

```bash
pnpm turbo:ci
```
