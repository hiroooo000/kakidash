[English](./README.md)

# kakidash

Mindmap Typescript/Javascript Library.

## Concept

**「思考を、ダッシュで書き出す」**

Kakidashのミッションは、**アウトプット速度の最大化**です。

脳内に浮かぶ膨大な思考やアイデアを、ボトルネックなくすべて書き出し切るために。

キーボードショートカットを駆使し、思考のスピードでマインドマップを広げていく体験を提供します。

## Features

- **マインドマップ作成**: ノードの追加、兄弟ノード、子ノードの操作
- **レイアウト**: 標準 (Standard/Both)、左揃え (Left)、右揃え (Right)
- **スタイリング**:
  - フォントサイズの調整
  - 太字 (`Bold`)、斜体 (`Italic`)、取り消し線 (`Strikethrough`)
  - パレットによる文字ごとの色変更 (Style Editor)
  - **テーマ**: 複数の組み込みテーマ (Default, Simple, Colorful, Dark) の切り替え
  - **アイコン設定**: コマンドパレットからのフラットアイコンおよび数字アイコン (0-9) の追加・削除 (`m` key)
- **インタラクション**:
  - ドラッグ＆ドロップによるノード移動・並び替え (PCのマウスおよびモバイルのタッチ操作に対応)
  - キーボードショートカットによる高速操作
  - **ヘルプモーダル**: ツールバーの「？」アイコンからアイコンの意味とショートカットキーの確認が可能
  - **複数選択**: Shift + Click または Shift + 矢印キーによる範囲選択
  - **一括操作**: 削除、コピー、切り取り、貼り付け、スタイル変更は選択された全ノードに適用されます
  - ズーム、パン (画面移動)
- **画像対応**: クリップボードからの画像貼り付け
- **Auto Link**: ノード内のURLを自動検出し、クリック可能なリンクに変換
- **インポート/エクスポート**:
  - JSON形式でのデータ保存・読み込み。
  - XMindファイル(.xmind)のインポート。
  - **画像エクスポート**: PNGおよびSVG形式でのマインドマップ画像出力（コマンドパレット > Export）。
  - **Markdownエクスポート**: マインドマップをMarkdown形式で出力（コマンドパレット > Export > Markdown）。
- **開発者向け**:
  - TypeScript対応
  - 読み取り専用 (Read-only) モード
  - イベントシステム

## Installation

```bash
pnpm add kakidash
```

## Usage

### 1. HTMLの準備

`kakidash` を表示するためのコンテナ要素 (`div` など) を用意します。
**重要**: コンテナには必ず `width` と `height` を CSS で指定してください。

```html
<!DOCTYPE html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <title>Kakidash Demo</title>
    <style>
      /* コンテナのサイズ指定は必須です */
      #mindmap-container {
        width: 100vw;
        height: 100vh;
        border: 1px solid #ccc; /* 境界線はお好みで */
        margin: 0;
        padding: 0;
        overflow: hidden; /* コンテナ内でのスクロールを防ぐため */
      }
      body {
        margin: 0;
      }
    </style>
  </head>
  <body>
    <div id="mindmap-container"></div>
    <!-- Script挿入場所 -->
  </body>
</html>
```

### 2. ライブラリの読み込みと初期化

#### A. NPM プロジェクト (Vite / Webpack など)

```bash
pnpm add kakidash
```

```typescript
import { Kakidash } from 'kakidash';

// コンテナ取得
const container = document.getElementById('mindmap-container');

// インスタンス化 (オプション指定可能)
const kakidash = new Kakidash(container, {
    locale: 'ja', // オプション: 'en' | 'ja' (デフォルト: 'en')
    maxNodeWidth: 200, // オプション: ノードの最大幅
    customStyles: {    // オプション: 初期のカスタムスタイル
        rootNode: { border: '2px solid red' }
    },
    disabledCommandPaletteFeatures: ['import'], // オプション: 特定の機能を無効化
    //getImage: (ref) => myImageMap[ref] // オプション: 拡大表示用にオリジナル画像を取得するコールバック
});

// 必要に応じて初期データをロードしたり、ノードを追加したりします
kakidash.addNode(kakidash.getRootId(), 'Hello World');
```

### 3. テーマの切り替え

テーマを動的に切り替えることができます:

```typescript
kakidash.setTheme('dark'); // 'default', 'simple', 'colorful', 'dark'
```

#### B. ブラウザ直接読み込み (Script Tag / CDN)

ビルド済みの `umd` ファイルを使用します。
グローバル変数 `window.kakidash` にライブラリが格納されます。

```html
<!-- ローカルのビルド済みファイルを読み込む場合 -->
<script src="./dist/kakidash.umd.js"></script>

<!-- または CDN (例: unpkg) 経由 (パッケージ公開後) -->
<!-- <script src="https://unpkg.com/kakidash/dist/kakidash.umd.js"></script> -->

<script>
    // UMDビルドでは window.kakidash オブジェクトの下にクラスがエクスポートされます
    const { Kakidash } = window.kakidash;

    // 初期化
    const container = document.getElementById('mindmap-container');
    const kakidash = new Kakidash(container);

    // 動作確認
    // 動作確認
    console.log('Kakidash initialized:', kakidash);
</script>
````

## スタイルのカスタマイズ

`updateGlobalStyles` を使用してカスタムスタイルを定義できます。設定は保存され、テーマが `'custom'` の場合に適用されます。

```javascript
// 1. カスタムスタイルを定義（いつでも実行可能）
// 設定は内部に保存されます
kakidash.updateGlobalStyles({
  // ルートノード（中心）のスタイル
  rootNode: {
    border: '4px solid gold',
    background: '#ffeeee',
    color: '#333', // フォント色
  },

  // 子ノード（枝）のスタイル
  childNode: {
    border: '2px dashed blue',
    background: 'white',
    color: '#555', // フォント色
  },

  // 接続線の色
  connection: {
    color: 'orange',
  },

  // マインドマップ全体の背景
  canvas: {
    background: '#fafafa', // 透明にする場合は 'transparent'
  },
});

// 2. カスタムテーマを有効化してスタイルを反映
kakidash.setTheme('custom');
```

### 指定可能なプロパティ一覧

すべての値は標準的なCSSの文字列として指定可能です。

| オブジェクト            | プロパティ   | 説明                 | 例                                                |
| ----------------------- | ------------ | -------------------- | ------------------------------------------------- |
| `rootNode`, `childNode` | `border`     | 枠線の指定           | `'2px solid red'`, `'none'`                       |
|                         | `background` | 背景色               | `'#ffffff'`, `'rgba(0,0,0,0.5)'`, `'transparent'` |
|                         | `color`      | 文字色               | `'#333'`, `'black'`                               |
| `connection`            | `color`      | 接続線の色           | `'#ccc'`, `'orange'`                              |
| `canvas`                | `background` | キャンバス全体の背景 | `'#f0f0f0'`, `'transparent'`                      |

## API Reference

### Methods

- **`new Kakidash(container: HTMLElement, options?: KakidashOptions)`**: インスタンスを生成します。
  - `options.locale`: ヘルプモーダルや通知・確認ダイアログなどの表示言語 ('en' | 'ja')。
  - `options.shortcuts`: キーボードショートカットのカスタマイズ。
  - `options.maxNodeWidth`: テキストノードの最大幅 (ピクセル、デフォルト: `300`、`-1` で無制限)。
  - `options.customStyles`: 初期のカスタムスタイル。
  - `options.fileHandler`: ファイルのインポート/エクスポート処理を差し替えるオプションハンドラー。
  - `options.notificationHandler`: 組み込みのノンブロッキング通知・確認モーダルを差し替えるオプションハンドラー (`{ notify?, confirm? }`)。
  - `options.disabledCommandPaletteFeatures`: コマンドパレットの特定の機能を無効化 ('search' | 'icon' | 'import' | 'export')。
  - `options.maxHistorySize`: Undo/Redo 用に保持する履歴の最大数 (デフォルト: `100`、`0` で履歴を無効化)。
- **`kakidash.addNode(parentId, topic)`**: 指定した親ノードに新しい子ノードを追加します。
- **`kakidash.getData()`**: 現在のマインドマップデータをJSONオブジェクトとして取得します。
- **`kakidash.loadData(data)`**: JSONデータを読み込み、マインドマップを描画します。画像埋め込み済みの旧形式データも自動移行して読み込めます。
- **`kakidash.getImages()`**: 現在メモリ（ImageStore）に保持されているすべてのオリジナル画像を取得します。
- **`kakidash.gcImages()`**: 使用されていない画像をメモリから削除します。
- **`kakidash.updateGlobalStyles(styles)`**: グローバルスタイルを更新します ('custom' テーマ選択時のみ有効)。
- **`kakidash.updateLayout(mode)`**: レイアウトモードを変更します ('Standard', 'Left', 'Right')。
- **`kakidash.setReadOnly(boolean)`**: 読み取り専用モードを切り替えます。
- **`kakidash.setMaxNodeWidth(width: number)`**: テキストノードの最大幅を設定します（-1で無制限）。
- **`kakidash.getMaxNodeWidth()`**: 現在の最大ノード幅を取得します。
- **`kakidash.undo()`**: 変更を元に戻します。
- **`kakidash.redo()`**: 元に戻した変更をやり直します。
- **`kakidash.toggleFold(nodeId)`**: ノードの折り畳み/展開を切り替えます。
- **`kakidash.getSelectedNodeId()`**: 現在選択されているノードのIDを取得します。
- **`kakidash.setSelectedNodeId(nodeId)`**: 指定したIDのノードを選択状態にします。
- **`kakidash.registerCommand(command)`**: コマンドパレットにカスタムコマンドを登録します。
  - `command.id`: コマンドの一意なID。
  - `command.topic`: パレットに表示される名前。
  - `command.execute`: 実行時に呼ばれるコールバック `(selectedNodeId: string | null) => void`。
- **`kakidash.updateNode(nodeId, { topic?, style?, icon? })`**: ノードを更新します。`icon` にはアイコンID ('check', 'star' など) を指定します。
- **`kakidash.on(event, listener)`**: イベントリスナーを登録します。
- **`kakidash.off(event, listener)`**: イベントリスナーを削除します。

### Events

| Event Name     | Payload                                                      | Description                                |
| -------------- | ------------------------------------------------------------ | ------------------------------------------ |
| `node:select`  | `string \| null`                                             | ノードが選択されたときに発火します。       |
| `node:add`     | `{ id: string; topic: string }`                              | 新しいノードが追加されたときに発火します。 |
| `node:remove`  | `string`                                                     | ノードが削除されたときに発火します。       |
| `node:update`  | `{ id: string; topic?: string; icon?: string }`              | ノードが更新されたときに発火します。       |
| `node:move`    | `{ nodeId: string; newParentId: string; position?: string }` | ノードが移動されたときに発火します。       |
| `model:load`   | `MindMapData`                                                | データがロードされたときに発火します。     |
| `model:change` | `void`                                                       | データモデルが変更されたときに発火します。 |
| `notification` | `{ message: string; type: 'info' \| 'warning' \| 'error' }` | ユーザー向け通知が発火されたときに通知されます。 |

```typescript
kakidash.on('node:select', (nodeId) => {
  console.log('Selected:', nodeId);
});
```

## Configuration

### Custom Shortcuts

コンストラクタのオプションでキーボードショートカットをカスタマイズできます。

```typescript
const kakidash = new Kakidash(container, {
  shortcuts: {
    // 'addChild' を Ctrl+N に変更する例
    addChild: [{ key: 'n', ctrlKey: true }],
  },
});
```

### Default Shortcuts Configuration (JSON)

以下はデフォルト設定の全量です。必要なキーのみを部分的に上書きできます。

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

| Key                                 | Description                             |
| ----------------------------------- | --------------------------------------- |
| `m`                                 | コマンドパレット (検索 / アイコン)      |
| `Arrow Keys`                        | ノード間の移動                          |
| `Shift + Arrow Keys`                | ノードの範囲選択                        |
| `h` / `j` / `k` / `l`               | ノード間の移動 (Vim風)                  |
| `F2` / `DblClick` / `Space` / `i`   | ノードの編集を開始 (画像の場合はズーム) |
| `Enter`                             | 兄弟ノードを追加 (下)                   |
| `Shift + Enter`                     | 兄弟ノードを追加 (上)                   |
| `Tab` / `a`                         | 子ノードを追加                          |
| `Shift + Tab` / `Shift + a`         | 親ノードを挿入                          |
| `Delete` / `Backspace`              | ノードを削除                            |
| `Ctrl/Cmd + z`                      | 元に戻す (Undo)                         |
| `Ctrl/Cmd + Shift + z` / `Ctrl + y` | やり直し (Redo)                         |
| `Ctrl/Cmd + C`                      | コピー                                  |
| `Ctrl/Cmd + X`                      | 切り取り                                |
| `Ctrl/Cmd + V`                      | 貼り付け (画像も可)                     |
| `Drag` (Canvas)                     | 画面のパン (移動)                       |
| `Wheel`                             | 上下スクロール (パン)                   |
| `Shift + Wheel`                     | 左右スクロール (パン)                   |
| `Ctrl/Cmd + Wheel`                  | ズームイン/アウト                       |
| `[`                                 | キャンバス拡大                          |
| `]`                                 | キャンバス縮小                          |
| `:`                                 | ズームリセット                          |
| Click `+/-` / `f`                   | ノードの展開/折り畳み                   |

### Editing (Text Input)

| Key             | Description      |
| --------------- | ---------------- |
| `Enter`         | 編集を確定       |
| `Shift + Enter` | 改行             |
| `Esc`           | 編集をキャンセル |

### Styling (Since selection)

| Key                         | Description                   |
| --------------------------- | ----------------------------- |
| `Shift + b`                 | 太字 (Bold) 切り替え          |
| `Shift + i`                 | 斜体 (Italic) 切り替え        |
| `Shift + x`                 | 取り消し線 (Strikethrough) 切り替え |
| `Shift + . (>)` / `.`       | フォントサイズ拡大            |
| `Shift + , (<)` / `,`       | フォントサイズ縮小            |
| `Shift + Alt + ArrowLeft / Right` | ノード幅の変更                |
| `1` - `7`                   | ノードの色を変更 (パレット順) |

## カスタムコマンドの登録

`registerCommand` を使用して、自身の関数をコマンドパレットに追加できます。

```typescript
board.registerCommand({
    id: 'rocket-launch',
    topic: '🚀 Rocket Launch',
    execute: (selectedNodeId) => {
        console.log('選択中のノード:', selectedNodeId);
        // ここに独自のロジックを記述します
        if (selectedNodeId) {
            board.updateNodeTopic(selectedNodeId, '🚀 LAUNCHED!');
        }
    }
});
```

登録されたコマンドはコマンドパレット（デフォルト：`m` キー）の一覧に表示されます。項目をクリックするか Enter キーを押すことで実行されます。

## 画像の管理 (ハイブリッド形式)

Kakidashは、大量の画像を効率的に扱うために「ハイブリッド保存方式」を採用しています。
- **サムネイル**: 軽量な画像データ。マインドマップのJSON内に直接保存されます。
- **オリジナル画像**: 高解像度の画像データ。JSONからは切り離され、メモリ上（`ImageStore`）で管理されます。これらはホストアプリケーション（VSCode拡張機能など）側でサイドカーフォルダ等に保存する必要があります。

### 実装例: VSCode拡張機能との連携

```typescript
// 1. 保存時
const data = kakidash.getData(); // 巨大な画像を含まない軽量なJSON
const images = kakidash.getImages(); // { 参照ID: Base64データ } のマップ

// 'data' を .kaki ファイルに、'images' を 'filename_images/' フォルダ等に保存します
saveToDisk(data, images);

// 2. 読み込み時
const { data, images } = loadFromDisk();
kakidash.loadData(data); // 旧形式（画像埋め込み）の場合も自動でマイグレーションされます
// コンストラクタの getImage コールバックを通じて、読み込んだ画像をライブラリに提供します
```

## データ形式 (JSON)

`getData()` / `loadData()` で入出力される JSON データの詳細仕様および JSON Schema については、以下を参照してください：

- [JSON データ仕様書](./docs/JSON_DATA_SPEC_ja.md)
- [JSON Schema (`kakidash.schema.json`)](./docs/schema/kakidash.schema.json)

## アーキテクチャ

ソフトウェアアーキテクチャの詳細や内部モジュールの依存関係については、以下を参照してください：

- [ソフトウェアアーキテクチャ設計書](./docs/SOFTWARE_ARCHITECTURE_ja.md)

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
> E2Eテストの実行にはブラウザとシステム依存関係のインストールが必要です。初回実行時や依存関係エラーが発生した場合は、以下のコマンドを実行してください：
> `npx playwright install --with-deps`

### Lint

```bash
pnpm lint
# or with turbo
pnpm turbo lint
```

### Documentation

TypeDocを使用してAPIドキュメントを生成します:

```bash
pnpm docs
```

`docs/` ディレクトリにドキュメントが生成されます。

### すべてのチェックを実行

型チェック、ビルド、テスト、Lint、ドキュメント生成を並列実行します:

```bash
pnpm turbo:ci
```
