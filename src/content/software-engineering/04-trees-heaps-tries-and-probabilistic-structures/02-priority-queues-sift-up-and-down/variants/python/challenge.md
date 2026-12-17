Implement an array-backed `MinPriorityQueue` and `schedule_top_k` helper in Python:

1. `MinPriorityQueue`:
   - Uses a monotonic `seq` counter internally so lower `priority` ranks first and equal priorities drain in FIFO order.
   - `push(item_id: str, priority: float) -> int`: validates non-empty `str` `item_id` and finite number `priority` (rejecting `bool`), appends at tail, sifts up via `(i - 1) // 2`, returns swaps performed.
   - `pop() -> dict | None`: removes root, promotes tail to index `0`, sifts down picking the smaller child, returns `{"id": str, "priority": int | float}` or `None`.
   - `peek() -> dict | None`, properties `size: int` and `is_empty: bool`.

2. `schedule_top_k(items: list[dict], k: int) -> list[dict]`:
   - Validates `items` (`len <= 100_000`) and non-negative integer `k` (rejecting `bool`), returns up to `min(k, len(items))` entries popped from `MinPriorityQueue`.
