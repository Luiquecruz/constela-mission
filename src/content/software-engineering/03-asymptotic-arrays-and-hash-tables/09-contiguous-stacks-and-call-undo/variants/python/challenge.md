Implement two contiguous-stack functions for delimiter parsing and bounded undo/redo history in Python:

1. `validate_delimiters(source: str) -> dict[str, bool | int | None]`
   - Rejects non-`str` inputs.
   - Checks nested `()`, `[]`, and `{}` while ignoring non-delimiter characters.
   - Returns `{"valid", "error_index", "max_depth"}`. On mismatch or empty pop returns `error_index = i`; on unclosed openers at end returns `error_index = len(source)`.

2. `run_undo_redo_history(commands: list[dict], max_depth: int) -> dict[str, list[str] | int]`
   - Rejects invalid `commands`, bad command shapes, or `max_depth` outside `1..100_000` (rejecting `bool`).
   - Commands are `{"type": "apply", "label": str}`, `{"type": "undo"}`, and `{"type": "redo"}`.
   - `apply` pushes `label` (evicting the oldest bottom entry if length exceeds `max_depth`, incrementing `evicted_count`) and **clears `redo_stack`**.
   - Returns `{"applied", "redo_count", "evicted_count"}`.
