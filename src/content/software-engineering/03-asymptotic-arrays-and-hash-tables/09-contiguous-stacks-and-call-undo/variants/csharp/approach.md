1. Implement `ValidateDelimiters` with a `Stack<char>`, tracking `MaxDepth` and returning early on mismatch/empty pop or leftover stack items.
2. Validate `commands` and `maxDepth` (`1..100_000`) in `RunUndoRedoHistory`.
3. Maintain O(1) bounded eviction for the undo deque and a `Stack<string>` for redo cleared on every `"apply"`.
