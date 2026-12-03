Implement two contiguous-stack functions for delimiter parsing and bounded undo/redo history in TypeScript:

1. `validateDelimiters(source: string): DelimiterValidationResult`
   - Rejects non-string inputs.
   - Scans `source` from left to right checking `()`, `[]`, and `{}` while ignoring all other characters.
   - Tracks `maxDepth` (maximum simultaneous open-delimiter stack height).
   - On mismatched closer or closer when stack is empty, immediately returns `{ valid: false, errorIndex: i, maxDepth }`.
   - At end of string: if stack is empty returns `{ valid: true, errorIndex: null, maxDepth }`; otherwise returns `{ valid: false, errorIndex: source.length, maxDepth }`.

2. `runUndoRedoHistory(commands: HistoryCommand[], maxDepth: number): UndoRedoSummary`
   - Rejects invalid/sparse `commands` arrays, invalid command objects/labels, or `maxDepth` outside integer `1..100_000`.
   - Commands are `{ type: 'apply', label: string }`, `{ type: 'undo' }`, `{ type: 'redo' }`.
   - `apply`: pushes `label` onto `undoStack` (evicting the oldest bottom entry and incrementing `evictedCount` if size exceeds `maxDepth`) and **clears `redoStack`**.
   - `undo`: if `undoStack` is non-empty, pops top item and pushes onto `redoStack`.
   - `redo`: if `redoStack` is non-empty, pops top item and pushes onto `undoStack`.
   - Returns `{ applied, redoCount: redoStack.length, evictedCount }` where `applied` preserves oldest-to-newest order on `undoStack`.
