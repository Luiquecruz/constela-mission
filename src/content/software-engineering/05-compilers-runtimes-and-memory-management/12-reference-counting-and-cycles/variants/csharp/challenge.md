Implement `RefCountHeap` in C# simulating deterministic reference counting, cascading reclamation, and cycle leak detection:

- **Record**: `RefCountStats(int LiveCount, int ReclaimedCount, int LiveBytes, IReadOnlyList<string> LeakedCycleIds, int LeakedBytes)`.
- **`void Allocate(string id, int sizeBytes)`**: validate non-empty unique `id` and `1 <= sizeBytes <= 100,000,000`; set `rootRefs = 1`, `refCount = 1`.
- **`void AddEdge(string fromId, string toId)`**: validate both live; add unique edge `fromId -> toId` and increment `toId`'s `refCount` (idempotent if already present).
- **`int RemoveEdge(string fromId, string toId)`**: validate edge exists; remove, cascade decrement if `0`, return reclaimed count.
- **`int ReleaseRoot(string id)`**: validate `rootRefs > 0`; decrement `rootRefs` and `refCount`, cascade if `0`, return reclaimed count.
- **`IReadOnlyList<string> DetectLeakedCycles()`**: return ordinal-sorted live IDs unreachable from any `rootRefs > 0` object.
- **`RefCountStats Stats()`**: return live counts, bytes, and leaked cycle summary.
