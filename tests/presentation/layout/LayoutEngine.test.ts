import { describe, it, expect, vi } from 'vitest';
import { LayoutEngine } from '../../../src/presentation/layout/LayoutEngine';
import { Node } from '../../../src/features/core/domain/Node';

describe('LayoutEngine', () => {
  it('should calculate layout for root node correctly', () => {
    const measureFn = vi.fn().mockImplementation((_node) => ({ width: 100, height: 40 }));
    const engine = new LayoutEngine(measureFn);

    const root = new Node('root-1', 'Root', null, true);

    const result = engine.calculate(root, 'Right');

    expect(result.nodes).toHaveLength(1);
    expect(result.nodes[0]).toEqual(
      expect.objectContaining({
        nodeId: 'root-1',
        x: 0,
        y: 0,
        width: 100,
        height: 40,
        isRoot: true,
      }),
    );
  });

  it('should recalculate cleanly without stale heightCache when the same instance is reused', () => {
    const sizes = new Map<string, { width: number; height: number }>([
      ['root', { width: 120, height: 40 }],
      ['child-1', { width: 100, height: 40 }],
      ['child-2', { width: 100, height: 40 }],
    ]);
    const measureFn = vi.fn((node: Node) => sizes.get(node.id) ?? { width: 100, height: 40 });
    const engine = new LayoutEngine(measureFn);

    const root = new Node('root', 'Root', null, true);
    const child1 = new Node('child-1', 'Child 1', 'root');
    root.addChild(child1);

    // 1st calculation: Right mode with 1 child
    const result1 = engine.calculate(root, 'Right');
    expect(result1.nodes).toHaveLength(2);
    expect(result1.connections).toHaveLength(1);
    expect(result1.nodes.find((n) => n.nodeId === 'child-1')?.y).toBe(0);

    // 2nd calculation: resize child-1 and add child-2
    sizes.set('child-1', { width: 140, height: 80 });
    const child2 = new Node('child-2', 'Child 2', 'root');
    root.addChild(child2);

    const result2 = engine.calculate(root, 'Right');
    expect(result2.nodes).toHaveLength(3);
    expect(result2.connections).toHaveLength(2);
    // child-1 height = 80 + 20 = 100, child-2 height = 40 + 20 = 60, total = 160
    // startY = -80 -> child-1 y = -80 + 50 = -30, child-2 y = 20 + 30 = 50
    const c1Layout2 = result2.nodes.find((n) => n.nodeId === 'child-1');
    const c2Layout2 = result2.nodes.find((n) => n.nodeId === 'child-2');
    expect(c1Layout2?.width).toBe(140);
    expect(c1Layout2?.height).toBe(80);
    expect(c1Layout2?.y).toBe(-30);
    expect(c2Layout2?.y).toBe(50);

    // 3rd calculation: fold root -> children omitted
    root.presentation.isFolded = true;
    const result3 = engine.calculate(root, 'Left');
    expect(result3.nodes).toHaveLength(1);
    expect(result3.connections).toHaveLength(0);

    // 4th calculation: unfold in Both mode -> children placed on opposite sides
    root.presentation.isFolded = false;
    const result4 = engine.calculate(root, 'Both');
    expect(result4.nodes).toHaveLength(3);
    expect(result4.nodes.find((n) => n.nodeId === 'child-1')?.direction).toBe('right');
    expect(result4.nodes.find((n) => n.nodeId === 'child-2')?.direction).toBe('left');
  });
});
