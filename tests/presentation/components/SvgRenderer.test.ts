import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SvgRenderer } from '../../../src/presentation/components/SvgRenderer';
import { LayoutEngine } from '../../../src/presentation/layout/LayoutEngine';
import { MindMap } from '../../../src/features/core/domain/MindMap';
import { Node } from '../../../src/features/core/domain/Node';
import { ThemeRegistry } from '../../../src/features/theme/registry/ThemeRegistry';
import type { LayoutMode } from '../../../src/features/core/domain/LayoutMode';

function renderMindMap(
  renderer: SvgRenderer,
  layoutEngine: LayoutEngine,
  mindMap: MindMap,
  selectedIds: Set<string> = new Set(),
  layoutMode: LayoutMode = 'Right',
): void {
  const layout = layoutEngine.calculate(mindMap.root, layoutMode);
  renderer.renderFromLayout(layout, mindMap, selectedIds, layoutMode);
}

describe('SvgRenderer Differential Rendering', () => {
  let container: HTMLElement;
  let renderer: SvgRenderer;
  let mindMap: MindMap;
  let layoutEngine: LayoutEngine;
  let onToggleFold: ReturnType<typeof vi.fn<(nodeId: string) => void>>;
  let getImage: ReturnType<typeof vi.fn<(ref: string) => string | undefined>>;

  beforeEach(() => {
    container = document.createElement('div');
    Object.defineProperty(container, 'clientWidth', { value: 1000, configurable: true });
    Object.defineProperty(container, 'clientHeight', { value: 800, configurable: true });
    document.body.appendChild(container);

    ThemeRegistry.getInstance().applyTheme(container, 'default');
    onToggleFold = vi.fn<(nodeId: string) => void>();
    getImage = vi.fn<(ref: string) => string | undefined>();
    renderer = new SvgRenderer(container, {
      onToggleFold,
      getImage,
    });

    const root = new Node('root', 'Root Topic', null, true);
    const child1 = new Node('child-1', 'Child 1', 'root');
    const child2 = new Node('child-2', 'Child 2', 'root');
    root.addChild(child1);
    root.addChild(child2);
    mindMap = new MindMap(root);

    layoutEngine = new LayoutEngine((node) => renderer.measureNode(node, mindMap));
  });

  it('should reuse existing node DOM elements and SVG connection paths across renders', () => {
    renderMindMap(renderer, layoutEngine, mindMap);

    const rootElBefore = renderer.getNodeElement('root');
    const child1ElBefore = renderer.getNodeElement('child-1');
    const pathsBefore = Array.from(renderer.svg.querySelectorAll('path'));

    expect(rootElBefore).toBeDefined();
    expect(child1ElBefore).toBeDefined();
    expect(pathsBefore).toHaveLength(2);

    // Update only child-2 topic and re-render
    const child2 = mindMap.findNode('child-2')!;
    child2.topic = 'Child 2 Updated';
    renderMindMap(renderer, layoutEngine, mindMap);

    const rootElAfter = renderer.getNodeElement('root');
    const child1ElAfter = renderer.getNodeElement('child-1');
    const pathsAfter = Array.from(renderer.svg.querySelectorAll('path'));

    expect(rootElAfter).toBe(rootElBefore);
    expect(child1ElAfter).toBe(child1ElBefore);
    expect(pathsAfter).toHaveLength(2);
    expect(pathsAfter[0]).toBe(pathsBefore[0]);
    expect(pathsAfter[1]).toBe(pathsBefore[1]);
    expect(renderer.getNodeElement('child-2')?.textContent).toBe('Child 2 Updated');
  });

  it('should add new nodes and remove deleted nodes, connections, and toggle buttons cleanly', () => {
    const child1 = mindMap.findNode('child-1')!;
    const grandChild = new Node('grand-1', 'Grandchild', 'child-1');
    child1.addChild(grandChild);
    mindMap.rebuildIndex();

    renderMindMap(renderer, layoutEngine, mindMap);
    expect(renderer.nodeContainer.querySelectorAll('.mindmap-node')).toHaveLength(4);
    expect(renderer.nodeContainer.querySelectorAll('.mindmap-toggle-btn')).toHaveLength(2); // root and child-1
    expect(renderer.svg.querySelectorAll('path')).toHaveLength(3);

    const rootEl = renderer.getNodeElement('root');
    const child2El = renderer.getNodeElement('child-2');

    // Add child-3 and remove child-1 (along with grand-1)
    const child3 = new Node('child-3', 'Child 3', 'root');
    mindMap.root.removeChild('child-1');
    mindMap.root.addChild(child3);
    mindMap.rebuildIndex();

    renderMindMap(renderer, layoutEngine, mindMap);

    expect(renderer.getNodeElement('root')).toBe(rootEl);
    expect(renderer.getNodeElement('child-2')).toBe(child2El);
    expect(renderer.getNodeElement('child-1')).toBeUndefined();
    expect(renderer.getNodeElement('grand-1')).toBeUndefined();
    expect(renderer.getNodeElement('child-3')).toBeDefined();

    expect(renderer.nodeContainer.querySelectorAll('.mindmap-node')).toHaveLength(3);
    expect(renderer.nodeContainer.querySelectorAll('.mindmap-toggle-btn')).toHaveLength(1); // only root
    expect(renderer.svg.querySelectorAll('path')).toHaveLength(2);
  });

  it('should update topic with auto-links, escape HTML, and add/change/remove icons on reused DOM', () => {
    renderMindMap(renderer, layoutEngine, mindMap);
    const child1El = renderer.getNodeElement('child-1')!;
    const child1 = mindMap.findNode('child-1')!;

    // Update topic to URL + malicious script tag + SVG icon
    child1.topic = 'Visit https://example.com and <script>alert(1)</script>';
    child1.icon = 'check';
    renderMindMap(renderer, layoutEngine, mindMap);

    expect(renderer.getNodeElement('child-1')).toBe(child1El);
    expect(child1El.querySelector('script')).toBeNull();
    const anchor = child1El.querySelector('a');
    expect(anchor?.getAttribute('href')).toBe('https://example.com');
    expect(anchor?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(child1El.querySelector('svg')).not.toBeNull();
    expect(child1El.querySelector('svg path')).not.toBeNull();

    // Change icon to emoji fallback
    child1.icon = '🔥';
    renderMindMap(renderer, layoutEngine, mindMap);
    expect(renderer.getNodeElement('child-1')).toBe(child1El);
    expect(child1El.querySelector('svg')).toBeNull();
    expect(child1El.textContent).toContain('🔥');

    // Remove icon and restore plain text
    child1.icon = undefined;
    child1.topic = 'Plain text';
    renderMindMap(renderer, layoutEngine, mindMap);
    expect(renderer.getNodeElement('child-1')).toBe(child1El);
    expect(child1El.querySelector('a')).toBeNull();
    expect(child1El.querySelector('svg')).toBeNull();
    expect(child1El.textContent).toBe('Plain text');
  });

  it('should handle image nodes and fetch latest image via zoom button on reused DOM', () => {
    const imgNode = new Node(
      'img-1',
      '',
      'root',
      false,
      undefined,
      undefined,
      false,
      undefined,
      { width: 200, height: 100 },
      undefined,
      'data:image/png;base64,thumb1',
      'ref-1',
    );
    mindMap.root.addChild(imgNode);
    mindMap.rebuildIndex();

    renderMindMap(renderer, layoutEngine, mindMap);
    const el = renderer.getNodeElement('img-1')!;
    const img = el.querySelector('img')!;
    expect(img.src).toContain('thumb1');
    expect(img.style.width).toBe('150px');
    expect(img.style.height).toBe('75px');

    // Update image node dimensions & ref without recreating node wrapper
    imgNode.thumbnail = 'data:image/png;base64,thumb2';
    imgNode.imageRef = 'ref-2';
    imgNode.imageSize = { width: 80, height: 60 };
    getImage.mockReturnValue('data:image/png;base64,full2');
    renderMindMap(renderer, layoutEngine, mindMap);

    expect(renderer.getNodeElement('img-1')).toBe(el);
    const updatedImg = el.querySelector('img')!;
    expect(updatedImg.src).toContain('thumb2');
    expect(updatedImg.style.width).toBe('80px');
    expect(updatedImg.style.height).toBe('60px');

    // Click zoom button -> should resolve latest ref-2 via getImage
    const zoomBtn = el.querySelector('div[title="Zoom Image"]') as HTMLElement;
    expect(zoomBtn).not.toBeNull();
    expect(zoomBtn.querySelector('svg')).not.toBeNull();
    zoomBtn.click();
    expect(getImage).toHaveBeenCalledWith('ref-2');

    // Close modal created by zoomNode
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  });

  it('should clear lingering custom styles and maxWidth when reverted', () => {
    const child1 = mindMap.findNode('child-1')!;
    child1.style = {
      color: 'rgb(255, 0, 0)',
      background: 'rgb(255, 255, 0)',
      fontSize: '20px',
      fontWeight: 'bold',
      fontStyle: 'italic',
      textDecoration: 'line-through',
    };
    child1.presentation.customWidth = 180;
    renderer.maxWidth = 300;

    renderMindMap(renderer, layoutEngine, mindMap);
    const el = renderer.getNodeElement('child-1')!;
    expect(el.style.fontWeight).toBe('bold');
    expect(el.style.fontStyle).toBe('italic');
    expect(el.style.textDecoration).toContain('line-through');
    expect(el.style.maxWidth).toBe('180px');
    expect(el.style.width).toBe('max-content');

    // Revert custom styles and switch to unlimited width (-1)
    child1.style = {};
    child1.presentation.customWidth = undefined;
    renderer.maxWidth = -1;

    renderMindMap(renderer, layoutEngine, mindMap);
    expect(renderer.getNodeElement('child-1')).toBe(el);
    expect(el.style.fontWeight).toBe('');
    expect(el.style.fontStyle).toBe('');
    expect(el.style.textDecoration).toBe('');
    expect(el.style.fontSize).toBe('');
    expect(el.style.maxWidth).toBe('');
    expect(el.style.width).toBe('');
    const textSpan = el.querySelector('span')!;
    expect(textSpan.style.whiteSpace).toBe('pre');
  });

  it('should clear selection styles when a selected node becomes deselected during re-render', () => {
    renderMindMap(renderer, layoutEngine, mindMap, new Set(['child-1']));
    const child1El = renderer.getNodeElement('child-1')!;
    expect(child1El.dataset.selected).toBe('true');

    // Simulate an explicit outline/boxShadow applied in browser DOM
    child1El.style.outline = '2px solid blue';
    child1El.style.boxShadow = '0 0 5px blue';

    renderMindMap(renderer, layoutEngine, mindMap, new Set(['child-2']));
    expect(renderer.getNodeElement('child-1')).toBe(child1El);
    expect(child1El.dataset.selected).toBeUndefined();
    expect(child1El.style.outline).toBe('');
    expect(child1El.style.boxShadow).toBe('');
    expect(renderer.getNodeElement('child-2')?.dataset.selected).toBe('true');
  });

  it('should sync toggle button state and remove descendant DOM when folding and unfolding', () => {
    const child1 = mindMap.findNode('child-1')!;
    child1.addChild(new Node('grand-1', 'Grandchild', 'child-1'));
    mindMap.rebuildIndex();

    renderMindMap(renderer, layoutEngine, mindMap);
    expect(renderer.nodeContainer.querySelectorAll('.mindmap-node')).toHaveLength(4);
    expect(renderer.svg.querySelectorAll('path')).toHaveLength(3);

    // Fold child-1
    child1.presentation.isFolded = true;
    renderMindMap(renderer, layoutEngine, mindMap);

    expect(renderer.getNodeElement('grand-1')).toBeUndefined();
    expect(renderer.nodeContainer.querySelectorAll('.mindmap-node')).toHaveLength(3);
    expect(renderer.svg.querySelectorAll('path')).toHaveLength(2);
    const toggleBtns = Array.from(
      renderer.nodeContainer.querySelectorAll<HTMLElement>('.mindmap-toggle-btn'),
    );
    expect(toggleBtns.map((b) => b.textContent).sort()).toEqual(['+', '-']);

    // Unfold child-1
    child1.presentation.isFolded = false;
    renderMindMap(renderer, layoutEngine, mindMap);
    expect(renderer.getNodeElement('grand-1')).toBeDefined();
    expect(renderer.nodeContainer.querySelectorAll('.mindmap-node')).toHaveLength(4);
    expect(renderer.svg.querySelectorAll('path')).toHaveLength(3);
  });

  it('should update toggle button count and positions when switching Right / Left / Both layouts', () => {
    renderMindMap(renderer, layoutEngine, mindMap, new Set(), 'Right');
    expect(renderer.nodeContainer.querySelectorAll('.mindmap-toggle-btn')).toHaveLength(1);

    renderMindMap(renderer, layoutEngine, mindMap, new Set(), 'Both');
    expect(renderer.nodeContainer.querySelectorAll('.mindmap-toggle-btn')).toHaveLength(2);

    renderMindMap(renderer, layoutEngine, mindMap, new Set(), 'Left');
    expect(renderer.nodeContainer.querySelectorAll('.mindmap-toggle-btn')).toHaveLength(1);
  });

  it('should update node and connection path styles cleanly when switching themes', () => {
    const registry = ThemeRegistry.getInstance();

    // Start with colorful theme
    mindMap.theme = 'colorful';
    registry.applyTheme(container, 'colorful');
    renderMindMap(renderer, layoutEngine, mindMap);

    const child1El = renderer.getNodeElement('child-1')!;
    const pathEl = renderer.svg.querySelector('path')!;
    expect(pathEl.getAttribute('stroke')).toBeTruthy();

    // Switch to custom theme -> stale stroke attribute must be cleared
    mindMap.theme = 'custom';
    registry.setCustomTheme({
      connection: { color: 'orange' },
      childNode: { border: '2px dashed blue' },
    });
    registry.applyTheme(container, 'custom');
    renderMindMap(renderer, layoutEngine, mindMap);

    expect(renderer.getNodeElement('child-1')).toBe(child1El);
    expect(renderer.svg.querySelector('path')).toBe(pathEl);
    expect(pathEl.getAttribute('stroke')).toBeNull();
    expect(pathEl.style.stroke).toContain('--mindmap-connection-color');
    expect(child1El.style.border).not.toContain('rgb(231, 76, 60)');
    expect(child1El.style.border).not.toContain('#E74C3C');

    // Switch to dark theme
    mindMap.theme = 'dark';
    registry.applyTheme(container, 'dark');
    renderMindMap(renderer, layoutEngine, mindMap);

    expect(pathEl.style.stroke).toBe('var(--mindmap-connection-color)');
    expect(child1El.style.border).toBe('var(--mindmap-child-border)');
  });
});
