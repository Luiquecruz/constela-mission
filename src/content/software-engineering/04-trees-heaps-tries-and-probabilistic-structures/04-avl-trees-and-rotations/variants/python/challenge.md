Implement a self-balancing `AvlTree` class for unique integers in Python:

- `insert(key: int) -> dict[str, bool | list[str]]`:
  - Rejects `bool` or non-`int` `key`.
  - Duplicate key returns `{"inserted": False, "rotations": []}` without altering tree.
  - Otherwise inserts `key`, updates heights bottom-up, and rebalances via `"right"`, `"left"`, `["left", "right"]` (LR), or `["right", "left"]` (RL).
- `contains(key: int) -> bool` (rejects non-`int`/`bool`).
- `in_order() -> list[int]`
- `height() -> int` (`0` when empty)
- `is_balanced() -> bool`
- Read-only property `size: int`.
