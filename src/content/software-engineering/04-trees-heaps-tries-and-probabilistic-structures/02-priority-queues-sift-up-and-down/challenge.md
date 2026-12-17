Implement an array-backed `MinPriorityQueue` and `scheduleTopK` helper in TypeScript:

1. `class MinPriorityQueue`
   - Internally wraps `{ id: string; priority: number }` with a monotonic `seq` counter so smaller `priority` ranks first and ties break by earlier insertion (`a.seq < b.seq`).
   - `push(id: string, priority: number): number`: validates non-empty string `id` (`typeof id === 'string'`), finite number `priority`, appends at tail, sifts up via `Math.floor((i - 1) / 2)`, and returns the swap count performed.
   - `pop(): QueueItem | null`: returns `null` when empty; otherwise removes root, promotes tail element to index `0`, sifts down swapping with the **smaller** existing child (`2*i + 1` vs `2*i + 2`), and returns `{ id, priority }`.
   - `peek(): QueueItem | null` and getters `size: number` and `isEmpty: boolean`.

2. `scheduleTopK(items: QueueItem[], k: number): QueueItem[]`
   - Validates dense array `items` (`length <= 100_000`), valid items, and non-negative safe integer `k`.
   - Pushes all `items` into a `MinPriorityQueue` and extracts up to `Math.min(k, items.length)` items in order.
