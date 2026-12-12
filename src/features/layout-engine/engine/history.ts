/**
 * Snapshot undo/redo. Layout documents are small immutable values, so a
 * snapshot per committed operation is simpler and safer than inverse ops.
 */
export class History<T> {
  private past: T[] = [];
  private future: T[] = [];

  constructor(private readonly limit = 100) {}

  /** Record `previous` before a committed change; clears the redo stack. */
  push(previous: T) {
    this.past.push(previous);
    if (this.past.length > this.limit) {
      this.past.shift();
    }
    this.future = [];
  }

  undo(current: T): T | undefined {
    const previous = this.past.pop();
    if (previous !== undefined) {
      this.future.push(current);
    }
    return previous;
  }

  redo(current: T): T | undefined {
    const next = this.future.pop();
    if (next !== undefined) {
      this.past.push(current);
    }
    return next;
  }

  get canUndo() {
    return this.past.length > 0;
  }

  get canRedo() {
    return this.future.length > 0;
  }

  clear() {
    this.past = [];
    this.future = [];
  }
}
