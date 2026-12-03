1. Scan `source` character by character with a delimiter stack and closing-to-opening map, tracking `max_depth`.
2. Validate `commands` and `max_depth` (`isinstance(v, bool)` guarded), using `collections.deque` for O(1) bounded undo eviction.
3. Implement `"apply"`, `"undo"`, and `"redo"` clearing `"redo_stack"` on `"apply"` and returning `list(undo_stack)`.
