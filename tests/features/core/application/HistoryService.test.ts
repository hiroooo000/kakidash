import { describe, it, expect, beforeEach } from 'vitest';
import { HistoryService } from '../../../../src/features/core/application/HistoryService';
import { DEFAULT_MAX_HISTORY_SIZE } from '../../../../src/features/core/application/HistoryManager';
import { MindMapData } from '../../../../src/features/core/domain/MindMapData';

function createState(step: number): MindMapData {
  return {
    nodeData: {
      id: 'root',
      topic: `Step ${step}`,
      root: true,
    },
  };
}

describe('HistoryService', () => {
  let service: HistoryService;

  beforeEach(() => {
    service = new HistoryService(10);
  });

  it('should save and undo state', () => {
    const state1 = { nodeData: { id: '1', topic: 'A' } } as MindMapData;
    const state2 = { nodeData: { id: '1', topic: 'B' } } as MindMapData;

    service.saveState(state1);
    expect(service.canUndo).toBe(true);

    const prev = service.undo(state2);
    expect(prev).toEqual(state1);
    expect(service.canUndo).toBe(false);
  });

  it('should redo state', () => {
    const state1 = { nodeData: { id: '1', topic: 'A' } } as MindMapData;
    const state2 = { nodeData: { id: '1', topic: 'B' } } as MindMapData;

    service.saveState(state1);
    const prev = service.undo(state2);
    expect(prev).toEqual(state1);
    expect(service.canRedo).toBe(true);

    const next = service.redo(state1);
    expect(next).toEqual(state2);
    expect(service.canRedo).toBe(false);
  });

  it('should default maxHistorySize to 100 and support 100 consecutive undo/redo steps', () => {
    expect(DEFAULT_MAX_HISTORY_SIZE).toBe(100);
    const historyService = new HistoryService();

    for (let i = 0; i < 100; i++) {
      historyService.saveState(createState(i));
    }

    let current = createState(100);
    for (let i = 99; i >= 0; i--) {
      expect(historyService.canUndo).toBe(true);
      const prev = historyService.undo(current);
      expect(prev).not.toBeNull();
      expect(prev?.nodeData.topic).toBe(`Step ${i}`);
      current = prev!;
    }
    expect(historyService.canUndo).toBe(false);

    for (let i = 1; i <= 100; i++) {
      expect(historyService.canRedo).toBe(true);
      const next = historyService.redo(current);
      expect(next).not.toBeNull();
      expect(next?.nodeData.topic).toBe(`Step ${i}`);
      current = next!;
    }
    expect(historyService.canRedo).toBe(false);
  });

  it('should discard the oldest entry when exceeding the default limit of 100', () => {
    const historyService = new HistoryService();

    for (let i = 0; i < 101; i++) {
      historyService.saveState(createState(i));
    }

    let undoCount = 0;
    let current = createState(101);
    while (historyService.canUndo) {
      const prev = historyService.undo(current);
      expect(prev).not.toBeNull();
      current = prev!;
      undoCount++;
    }

    expect(undoCount).toBe(100);
    expect(current.nodeData.topic).toBe('Step 1');
  });

  it('should respect custom maxHistorySize', () => {
    const historyService = new HistoryService(5);

    for (let i = 0; i < 8; i++) {
      historyService.saveState(createState(i));
    }

    let undoCount = 0;
    let current = createState(8);
    while (historyService.canUndo) {
      const prev = historyService.undo(current);
      expect(prev).not.toBeNull();
      current = prev!;
      undoCount++;
    }

    expect(undoCount).toBe(5);
    expect(current.nodeData.topic).toBe('Step 3');
  });

  it('should disable history retention when maxHistorySize is 0', () => {
    const historyService = new HistoryService(0);
    historyService.saveState(createState(0));
    historyService.saveState(createState(1));

    expect(historyService.canUndo).toBe(false);
    expect(historyService.undo(createState(2))).toBeNull();
    expect(historyService.canRedo).toBe(false);
  });

  it('should normalize invalid maxHistorySize values safely', () => {
    const negativeHistory = new HistoryService(-5);
    negativeHistory.saveState(createState(0));
    expect(negativeHistory.canUndo).toBe(false);

    const decimalHistory = new HistoryService(2.9);
    decimalHistory.saveState(createState(0));
    decimalHistory.saveState(createState(1));
    decimalHistory.saveState(createState(2));
    let current = createState(3);
    let decimalUndos = 0;
    while (decimalHistory.canUndo) {
      current = decimalHistory.undo(current)!;
      decimalUndos++;
    }
    expect(decimalUndos).toBe(2);

    const nanHistory = new HistoryService(Number.NaN);
    for (let i = 0; i < 101; i++) {
      nanHistory.saveState(createState(i));
    }
    let nanUndos = 0;
    let nanCurrent = createState(101);
    while (nanHistory.canUndo) {
      nanCurrent = nanHistory.undo(nanCurrent)!;
      nanUndos++;
    }
    expect(nanUndos).toBe(100);

    const infHistory = new HistoryService(Number.POSITIVE_INFINITY);
    for (let i = 0; i < 101; i++) {
      infHistory.saveState(createState(i));
    }
    let infUndos = 0;
    let infCurrent = createState(101);
    while (infHistory.canUndo) {
      infCurrent = infHistory.undo(infCurrent)!;
      infUndos++;
    }
    expect(infUndos).toBe(100);
  });
});
