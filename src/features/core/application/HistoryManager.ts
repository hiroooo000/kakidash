/** Default maximum number of history states retained for undo/redo. */
export const DEFAULT_MAX_HISTORY_SIZE = 100;

/**
 * Manages undo/redo state history using a bounded stack.
 */
export class HistoryManager<T> {
  private past: T[] = [];
  private future: T[] = [];
  private readonly maxHistorySize: number;

  /**
   * Creates a new `HistoryManager`.
   * @param maxHistorySize Maximum number of history states to retain. Defaults to `100`.
   */
  constructor(maxHistorySize: number = DEFAULT_MAX_HISTORY_SIZE) {
    this.maxHistorySize = Number.isFinite(maxHistorySize)
      ? Math.max(0, Math.floor(maxHistorySize))
      : DEFAULT_MAX_HISTORY_SIZE;
  }

  push(state: T): void {
    this.past.push(state);
    if (this.past.length > this.maxHistorySize) {
      this.past.shift();
    }
    // Clear future when new state is pushed
    this.future = [];
  }

  undo(currentState: T): T | null {
    if (this.past.length === 0) {
      return null;
    }

    const previousState = this.past.pop();
    if (previousState) {
      this.future.push(currentState);
      return previousState;
    }
    return null;
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  // Future-proof for Redo
  redo(currentState: T): T | null {
    if (this.future.length === 0) {
      return null;
    }

    const nextState = this.future.pop();
    if (nextState) {
      this.past.push(currentState);
      if (this.past.length > this.maxHistorySize) {
        this.past.shift();
      }
      return nextState;
    }
    return null;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  clear(): void {
    this.past = [];
    this.future = [];
  }
}
