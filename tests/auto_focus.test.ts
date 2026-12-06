import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Kakidash } from '../src/index';

describe('Auto-Focus on Center Node', () => {
  let container: HTMLElement;
  let mindMap: Kakidash;

  beforeEach(() => {
    container = document.createElement('div');
    container.style.width = '800px';
    container.style.height = '600px';
    container.style.position = 'absolute';
    container.style.top = '0';
    container.style.left = '0';
    Object.defineProperty(container, 'clientWidth', { value: 800, configurable: true });
    Object.defineProperty(container, 'clientHeight', { value: 600, configurable: true });
    document.body.appendChild(container);

    mindMap = new Kakidash(container);
  });

  afterEach(() => {
    mindMap.destroy();
    if (document.body.contains(container)) {
      document.body.removeChild(container);
    }
  });

  it('should select the node closest to the viewport center when pressing arrow keys without selection', () => {
    const root = mindMap.getRoot();
    expect(root).not.toBeNull();

    // 1. Only root exists -> selects root
    mindMap.selectNode(null);
    expect(mindMap.getSelectedNodeId()).toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(mindMap.getSelectedNodeId()).toBe(root.id);

    // 2. Add child and grandchild (in happy-dom each node measures 100x40:
    //    root center=(0,0), child center=(180,0), grandchild center=(360,0))
    const child = mindMap.addNode(root.id, 'Child')!;
    const grandChild = mindMap.addNode(child.id, 'GrandChild')!;

    // Default initial pan in Right mode is (160, 300).
    // Pan (-120, 0) -> targetPanX=40 -> container center (400, 300) maps to local (360, 0) = grandChild center
    mindMap.panBoard(-120, 0);
    mindMap.selectNode(null);
    expect(mindMap.getSelectedNodeId()).toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(mindMap.getSelectedNodeId()).toBe(grandChild.id);

    // 3. Pan (+360, 0) -> targetPanX=400 -> container center (400, 300) maps to local (0, 0) = root center
    mindMap.panBoard(360, 0);
    mindMap.selectNode(null);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(mindMap.getSelectedNodeId()).toBe(root.id);

    // 4. Fold child while viewport center is on grandchild local x=360:
    //    folded grandchild is hidden, so closest visible node should be child (180,0) rather than root (0,0)
    mindMap.panBoard(-360, 0);
    mindMap.toggleFold(child.id);
    mindMap.selectNode(null);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(mindMap.getSelectedNodeId()).toBe(child.id);
  });
});
