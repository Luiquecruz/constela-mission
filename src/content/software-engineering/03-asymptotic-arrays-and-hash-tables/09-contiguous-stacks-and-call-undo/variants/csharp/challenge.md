Implement `StackTools` and its result records for delimiter validation and bounded undo/redo history in C#:

1. `DelimiterValidationResult(bool Valid, int? ErrorIndex, int MaxDepth)` and `StackTools.ValidateDelimiters(string source)`
   - Rejects `null` `source`.
   - Validates `()`, `[]`, and `{}` while ignoring non-delimiter characters, reporting `ErrorIndex = i` on mismatch/empty pop or `source.Length` if unclosed openers remain at end.

2. `HistoryCommand(string Type, string? Label = null)`, `UndoRedoSummary(IReadOnlyList<string> Applied, int RedoCount, int EvictedCount)`, and `StackTools.RunUndoRedoHistory(IReadOnlyList<HistoryCommand> commands, int maxDepth)`
   - Validates `commands` non-null, non-null items, valid command types (`"apply"`, `"undo"`, `"redo"`), non-null `Label` on `"apply"`, and `1 <= maxDepth <= 100_000`.
   - `"apply"` appends `Label` (evicting the oldest bottom entry if size exceeds `maxDepth`) and **clears** `redoStack`.
