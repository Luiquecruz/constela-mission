export interface DelimiterValidationResult {
  valid: boolean;
  errorIndex: number | null;
  maxDepth: number;
}

export type HistoryCommand =
  | { type: 'apply'; label: string }
  | { type: 'undo' }
  | { type: 'redo' };

export interface UndoRedoSummary {
  applied: string[];
  redoCount: number;
  evictedCount: number;
}

export function validateDelimiters(source: string): DelimiterValidationResult {
  // TODO: validate nested (), [], {} delimiters and report maxDepth / first errorIndex
  void source;
  return { valid: false, errorIndex: 0, maxDepth: 0 };
}

export function runUndoRedoHistory(commands: HistoryCommand[], maxDepth: number): UndoRedoSummary {
  // TODO: simulate dual-stack undo/redo with bounded capacity and redo invalidation on apply
  void commands;
  void maxDepth;
  return { applied: [], redoCount: 0, evictedCount: 0 };
}
