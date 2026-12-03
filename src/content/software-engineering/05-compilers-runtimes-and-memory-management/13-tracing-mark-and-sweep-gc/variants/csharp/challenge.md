Implement `MarkSweepCollector` in C# modeling iterative cycle-safe Mark-and-Sweep garbage collection:

- **Record**: `CollectResult(int MarkedCount, int SweptCount, int ReclaimedBytes, int LiveBytes, IReadOnlyList<string> ReclaimedIds)`.
- **`void Allocate(string id, int sizeBytes)`**: validate unique non-whitespace `id` and `1 <= sizeBytes <= 100,000,000`. Newly allocated objects begin unrooted.
- **`void AddRoot(string id)` / `void RemoveRoot(string id)`**: validate `id` exists; toggle root pin.
- **`void AddReference(string fromId, string toId)` / `void RemoveReference(string fromId, string toId)`**: validate both exist; toggle directed edge.
- **`CollectResult Collect()`**: iterate outward from `roots` marking newly reached nodes before queueing, sweep unmarked objects, sort `ReclaimedIds` with `StringComparer.Ordinal`, reset marks cleanly, and return summary.
- **`IReadOnlyList<string> LiveIds()`**: return ordinal-sorted currently live IDs.
