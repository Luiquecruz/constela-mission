Implement `QueueItem`, `MinPriorityQueue`, and `PriorityScheduler.ScheduleTopK` in C#:

- `public record QueueItem(string Id, double Priority);`
- `MinPriorityQueue`:
  - Properties: `int Size`, `bool IsEmpty`.
  - `int Push(string id, double priority)`: validates non-null/non-empty `id` and finite `priority`, attaches monotonic `seq` tie-breaker, sifts up via `(i - 1) / 2`, returns swaps performed.
  - `QueueItem? Pop()`: removes root, moves tail to `0`, sifts down choosing the smaller existing child.
  - `QueueItem? Peek()`.
- `IReadOnlyList<QueueItem> PriorityScheduler.ScheduleTopK(IReadOnlyList<QueueItem> items, int k)`: validates `items` (`Count <= 100_000`, non-null items) and `k >= 0`, extracts `min(k, items.Count)` items in order.
