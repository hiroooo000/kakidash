// @vitest-environment happy-dom
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest';
import { Kakidash } from '../src/index';
import { ThemeRegistry } from '../src/features/theme/registry/ThemeRegistry';

describe('MindMapController Single Render Guarantee', () => {
  let container: HTMLElement;
  let board: Kakidash;
  let renderFromLayoutSpy: MockInstance;

  beforeEach(() => {
    container = document.createElement('div');
    Object.defineProperty(container, 'clientWidth', { value: 800, configurable: true });
    Object.defineProperty(container, 'clientHeight', { value: 600, configurable: true });
    document.body.appendChild(container);

    board = new Kakidash(container);
    renderFromLayoutSpy = vi.spyOn((board.controller as any).renderer, 'renderFromLayout');
    renderFromLayoutSpy.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    board.destroy();
    if (document.body.contains(container)) {
      document.body.removeChild(container);
    }
  });

  it('should render exactly once for addNode, addSibling, insertParent, and deleteNode', () => {
    const rootId = board.getRootId();

    const child = board.addNode(rootId, 'Child 1')!;
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);

    renderFromLayoutSpy.mockClear();
    const sibling = board.addSibling(child.id, 'after', 'Sibling')!;
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);

    renderFromLayoutSpy.mockClear();
    const inserted = board.insertParent(sibling.id, 'Inserted Parent')!;
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);

    renderFromLayoutSpy.mockClear();
    board.deleteNode(inserted.id);
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);
  });

  it('should render exactly once for updateNode (topic, style, icon) and updateNodeWidth', () => {
    const child = board.addNode(board.getRootId(), 'Node')!;

    renderFromLayoutSpy.mockClear();
    board.updateNode(child.id, { topic: 'Updated' });
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);

    renderFromLayoutSpy.mockClear();
    board.updateNode(child.id, { style: { fontWeight: 'bold', color: 'red' } });
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);

    renderFromLayoutSpy.mockClear();
    board.updateNode(child.id, { icon: 'check' });
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);

    renderFromLayoutSpy.mockClear();
    board.controller.updateNodeWidth(child.id, 40);
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);
  });

  it('should render exactly once for moveNode, toggleFold, pasteNode, and cutNode', () => {
    const parent1 = board.addNode(board.getRootId(), 'Parent 1')!;
    const child = board.addNode(parent1.id, 'Child')!;
    const parent2 = board.addNode(board.getRootId(), 'Parent 2')!;

    renderFromLayoutSpy.mockClear();
    board.moveNode(child.id, parent2.id, 'right');
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);

    renderFromLayoutSpy.mockClear();
    board.toggleFold(parent2.id);
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);

    board.copyNode(parent2.id);
    renderFromLayoutSpy.mockClear();
    board.pasteNode(parent1.id);
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);

    renderFromLayoutSpy.mockClear();
    board.cutNode(parent1.id);
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);
  });

  it('should render exactly once for undo, redo, and loadData with theme applied before render', () => {
    const child = board.addNode(board.getRootId(), 'Child')!;
    expect(child).not.toBeNull();

    renderFromLayoutSpy.mockClear();
    board.undo();
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);

    renderFromLayoutSpy.mockClear();
    board.redo();
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);

    const snapshot = board.getData();
    snapshot.theme = 'colorful';

    let themeDuringRender: string | undefined;
    renderFromLayoutSpy.mockClear();
    renderFromLayoutSpy.mockImplementationOnce(() => {
      themeDuringRender = ThemeRegistry.getInstance().getCurrentTheme().name;
    });

    board.loadData(snapshot);
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);
    expect(themeDuringRender).toBe('colorful');
  });

  it('should render exactly once for setTheme and updateGlobalStyles', () => {
    renderFromLayoutSpy.mockClear();
    board.setTheme('custom');
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);

    renderFromLayoutSpy.mockClear();
    board.updateGlobalStyles({ rootNode: { border: '2px solid blue' } });
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);
  });

  it('should render exactly once for setLayoutMode', () => {
    renderFromLayoutSpy.mockClear();
    board.setLayoutMode('Left');
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);

    renderFromLayoutSpy.mockClear();
    board.setLayoutMode('Both');
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);
  });

  it('should render only once at the end of batch()', () => {
    renderFromLayoutSpy.mockClear();
    board.batch(() => {
      board.addNode(board.getRootId(), 'Batch 1');
      board.addNode(board.getRootId(), 'Batch 2');
      board.addNode(board.getRootId(), 'Batch 3');
    });
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);
  });

  it('should render once on addChildNode and not trigger extra render on onEditEnd', () => {
    const modelChangeSpy = vi.fn();
    board.on('model:change', modelChangeSpy);

    renderFromLayoutSpy.mockClear();
    board.addChildNode(board.getRootId());
    expect(renderFromLayoutSpy).toHaveBeenCalledTimes(1);
    expect(modelChangeSpy).not.toHaveBeenCalled();

    renderFromLayoutSpy.mockClear();
    board.controller.onEditEnd();
    expect(modelChangeSpy).toHaveBeenCalledTimes(1);
    expect(renderFromLayoutSpy).not.toHaveBeenCalled();
  });
});
