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

const MAX_DEPTH = 100_000;
const MATCHING_OPENER: Record<string, string> = {
  ')': '(',
  ']': '[',
  '}': '{',
};

export function validateDelimiters(source: string): DelimiterValidationResult {
  if (typeof source !== 'string') {
    throw new Error('source must be a string');
  }

  const stack: string[] = [];
  let maxDepth = 0;

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
      if (stack.length > maxDepth) {
        maxDepth = stack.length;
      }
    } else if (ch === ')' || ch === ']' || ch === '}') {
      if (stack.length === 0 || stack.pop() !== MATCHING_OPENER[ch]) {
        return { valid: false, errorIndex: i, maxDepth };
      }
    }
  }

  if (stack.length > 0) {
    return { valid: false, errorIndex: source.length, maxDepth };
  }
  return { valid: true, errorIndex: null, maxDepth };
}

export function runUndoRedoHistory(commands: HistoryCommand[], maxDepth: number): UndoRedoSummary {
  if (!Array.isArray(commands)) {
    throw new Error('commands must be an array');
  }
  if (!Number.isSafeInteger(maxDepth) || maxDepth < 1 || maxDepth > MAX_DEPTH) {
    throw new Error('maxDepth must be an integer between 1 and 100,000');
  }

  let undoBuffer: string[] = [];
  let undoHead = 0;
  let redoStack: string[] = [];
  let evictedCount = 0;

  for (let i = 0; i < commands.length; i++) {
    if (!(i in commands)) {
      throw new Error('commands must not be sparse');
    }
    const cmd = commands[i];
    if (!cmd || typeof cmd !== 'object') {
      throw new Error('each command must be an object');
    }

    if (cmd.type === 'apply') {
      if (typeof cmd.label !== 'string') {
        throw new Error('apply command requires string label');
      }
      undoBuffer.push(cmd.label);
      if (undoBuffer.length - undoHead > maxDepth) {
        undoHead++;
        evictedCount++;
        if (undoHead > 64 && undoHead * 2 >= undoBuffer.length) {
          undoBuffer = undoBuffer.slice(undoHead);
          undoHead = 0;
        }
      }
      redoStack = [];
    } else if (cmd.type === 'undo') {
      if (undoBuffer.length > undoHead) {
        const item = undoBuffer.pop()!;
        redoStack.push(item);
      }
    } else if (cmd.type === 'redo') {
      if (redoStack.length > 0) {
        const item = redoStack.pop()!;
        undoBuffer.push(item);
      }
    } else {
      throw new Error('unknown history command type');
    }
  }

  return {
    applied: undoBuffer.slice(undoHead),
    redoCount: redoStack.length,
    evictedCount,
  };
}
