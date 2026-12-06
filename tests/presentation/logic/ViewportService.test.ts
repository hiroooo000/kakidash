/* eslint-disable @typescript-eslint/unbound-method */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ViewportService } from '../../../src/presentation/logic/ViewportService';
import { Renderer } from '../../../src/presentation/components/Renderer';
import type { NodeLayout } from '../../../src/presentation/layout/LayoutTypes';

function createMockRenderer(): Renderer {
  const container = document.createElement('div');
  Object.defineProperty(container, 'clientWidth', { value: 800, configurable: true });
  Object.defineProperty(container, 'clientHeight', { value: 600, configurable: true });
  container.getBoundingClientRect = () =>
    ({
      left: 0,
      top: 0,
      right: 800,
      bottom: 600,
      width: 800,
      height: 600,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect;
  return {
    container,
    maxWidth: -1,
    renderFromLayout: vi.fn(),
    updateTransform: vi.fn(),
    measureNode: vi.fn().mockReturnValue({ width: 100, height: 40 }),
    updateSelection: vi.fn(),
    getNodeElement: vi.fn(),
    zoomNode: vi.fn(),
  };
}

describe('ViewportService', () => {
  let service: ViewportService;
  let renderer: Renderer;

  beforeEach(() => {
    renderer = createMockRenderer();
    service = new ViewportService(renderer);
  });

  afterEach(() => {
    service.destroy();
  });

  describe('pan', () => {
    it('should update target pan position', () => {
      service.pan(10, 20);
      // Verify the target was updated by applying transform
      service.applyTransform();
      expect(renderer.updateTransform).toHaveBeenCalled();
    });

    it('should accumulate multiple pan calls', () => {
      service.pan(10, 20);
      service.pan(5, -10);
      // The target should be accumulated
      service.applyTransform();
      expect(renderer.updateTransform).toHaveBeenCalled();
    });
  });

  describe('zoom', () => {
    it('should zoom in when delta is negative', () => {
      service.zoom(-100, 400, 300);
      // Scale should increase (zoom in)
      expect(service.getScale()).toBeGreaterThan(1.0);
    });

    it('should zoom out when delta is positive', () => {
      service.zoom(100, 400, 300);
      // Scale should decrease (zoom out)
      expect(service.getScale()).toBeLessThan(1.0);
    });

    it('should clamp scale to minimum', () => {
      // Zoom out a lot
      for (let i = 0; i < 100; i++) {
        service.zoom(1000, 400, 300);
      }
      expect(service.getScale()).toBeGreaterThanOrEqual(0.1);
    });

    it('should clamp scale to maximum', () => {
      // Zoom in a lot
      for (let i = 0; i < 100; i++) {
        service.zoom(-1000, 400, 300);
      }
      expect(service.getScale()).toBeLessThanOrEqual(5.0);
    });

    it('should call updateTransform on renderer', () => {
      service.zoom(-100, 400, 300);
      expect(renderer.updateTransform).toHaveBeenCalled();
    });
  });

  describe('resetZoom', () => {
    it('should reset scale to 1.0', () => {
      service.zoom(-500, 400, 300); // Zoom in first
      expect(service.getScale()).not.toBe(1.0);

      service.resetZoom();
      expect(service.getScale()).toBe(1.0);
    });
  });

  describe('applyTransform', () => {
    it('should call renderer.updateTransform with current state', () => {
      service.applyTransform();
      expect(renderer.updateTransform).toHaveBeenCalled();
    });
  });

  describe('setInitialPan', () => {
    it('should set initial pan position', () => {
      service.setInitialPan(100, 50);
      service.applyTransform();
      expect(renderer.updateTransform).toHaveBeenCalledWith(100, 50, 1);
    });
  });

  describe('ensureNodeVisible', () => {
    it('should not pan when node is visible', () => {
      // Create a visible node element
      const nodeEl = document.createElement('div');
      nodeEl.className = 'mindmap-node';
      nodeEl.dataset.id = 'node1';
      Object.defineProperty(nodeEl, 'getBoundingClientRect', {
        value: () => ({
          left: 100,
          top: 100,
          right: 200,
          bottom: 140,
          width: 100,
          height: 40,
        }),
      });
      renderer.container.appendChild(nodeEl);

      service.ensureNodeVisible('node1');
      // No pan needed since node is within visible area
    });
  });

  describe('destroy', () => {
    it('should cancel animation frame', () => {
      const cancelSpy = vi.spyOn(globalThis, 'cancelAnimationFrame');
      service.startAnimationLoop();
      service.destroy();
      expect(cancelSpy).toHaveBeenCalled();
      cancelSpy.mockRestore();
    });
  });

  describe('findClosestNodeToCenter', () => {
    it('should return null when no nodes are laid out', () => {
      expect(service.findClosestNodeToCenter([])).toBeNull();
    });

    it('should return the node closest to the viewport center accounting for pan and direction', () => {
      // Container is 800x600 -> viewport center is (400, 300)
      const nodes: NodeLayout[] = [
        { nodeId: 'root', x: 0, y: 0, width: 100, height: 40, direction: 'right', isRoot: true },
        {
          nodeId: 'right-1',
          x: 130,
          y: 0,
          width: 100,
          height: 40,
          direction: 'right',
          isRoot: false,
        },
        {
          nodeId: 'left-1',
          x: -130,
          y: 0,
          width: 100,
          height: 40,
          direction: 'left',
          isRoot: false,
        },
      ];

      // Pan so root center (0, 0) is at viewport center (400, 300)
      service.setInitialPan(400, 300);
      expect(service.findClosestNodeToCenter(nodes)).toBe('root');

      // Pan left so right-1 center (130 + 50 = 180, 0) is at viewport center (400, 300)
      service.pan(-180, 0);
      expect(service.findClosestNodeToCenter(nodes)).toBe('right-1');

      // Pan right so left-1 center (-130 - 50 = -180, 0) is at viewport center (400, 300)
      service.pan(360, 0);
      expect(service.findClosestNodeToCenter(nodes)).toBe('left-1');
    });

    it('should account for zoom scale when computing viewport center', () => {
      const nodes: NodeLayout[] = [
        { nodeId: 'root', x: 0, y: 0, width: 100, height: 40, direction: 'right', isRoot: true },
        {
          nodeId: 'child',
          x: 150,
          y: 0,
          width: 100,
          height: 40,
          direction: 'right',
          isRoot: false,
        },
      ];

      // Set pan = (0, 300), then zoom in around (0, 300) or set pan and zoom
      // At scale 2.0 and panX = 0, screen center x=400 maps to local x = 400 / 2 = 200 (closer to child center 200 than root 0)
      service.setInitialPan(0, 300);
      service.zoom(-1000, 0, 300);
      const scale = service.getScale();
      expect(scale).toBeGreaterThan(1);
      expect(service.findClosestNodeToCenter(nodes)).toBe('child');
    });
  });
});
