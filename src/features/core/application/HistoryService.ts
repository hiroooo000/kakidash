import { MindMapData } from '../domain/MindMapData';
import { DEFAULT_MAX_HISTORY_SIZE, HistoryManager } from './HistoryManager';

/**
 * Application service managing undo/redo snapshots of `MindMapData`.
 */
export class HistoryService {
  private historyManager: HistoryManager<MindMapData>;

  /**
   * Creates a new `HistoryService`.
   * @param maxHistorySize Maximum number of undo/redo states to retain. Defaults to `100`.
   */
  constructor(maxHistorySize: number = DEFAULT_MAX_HISTORY_SIZE) {
    this.historyManager = new HistoryManager<MindMapData>(maxHistorySize);
  }

  saveState(state: MindMapData): void {
    this.historyManager.push(state);
  }

  undo(currentState: MindMapData): MindMapData | null {
    return this.historyManager.undo(currentState);
  }

  redo(currentState: MindMapData): MindMapData | null {
    return this.historyManager.redo(currentState);
  }

  get canUndo(): boolean {
    return this.historyManager.canUndo;
  }

  get canRedo(): boolean {
    return this.historyManager.canRedo;
  }
}
