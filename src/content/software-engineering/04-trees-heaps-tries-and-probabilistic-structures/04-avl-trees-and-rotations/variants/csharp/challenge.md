Implement `AvlInsertResult` and `AvlTree` in C#:

- `public record AvlInsertResult(bool Inserted, IReadOnlyList<string> Rotations);`
- `AvlTree`:
  - `int Size` property.
  - `AvlInsertResult Insert(int key)`: returns `Inserted = false` with empty `Rotations` on duplicates; otherwise inserts and rebalances LL (`["right"]`), RR (`["left"]`), LR (`["left", "right"]`), and RL (`["right", "left"]`).
  - `bool Contains(int key)`
  - `IReadOnlyList<int> InOrder()`
  - `int Height()` (`0` when empty)
  - `bool IsBalanced()`
