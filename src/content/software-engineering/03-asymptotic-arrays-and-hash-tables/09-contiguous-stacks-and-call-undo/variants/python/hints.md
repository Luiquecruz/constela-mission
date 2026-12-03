Always clear `redo_stack` inside the `"apply"` branch—forgetting to purge redo after an `undo` leaves stale future commands reachable.

---

Use `collections.deque` for `undo_stack` so evicting the oldest bottom item (`popleft()`) runs in O(1) time without shifting list elements.

---

Remember that unclosed delimiters left on the stack after scanning the whole string must return `"valid": False` with `"error_index": len(source)`.
