1. Implement `validateDelimiters` with a bracket stack, matching lookup map, and `maxDepth` counter, handling mismatch/empty-pop early returns and leftover openers at `source.length`.
2. Validate `commands` (including sparse array holes and command shapes) and `maxDepth` (`1..100_000`) inside `runUndoRedoHistory`.
3. Process `apply`, `undo`, and `redo` across `undoStack` (evicting bottom when exceeding `maxDepth` and clearing `redoStack` on `apply`) and `redoStack`.
