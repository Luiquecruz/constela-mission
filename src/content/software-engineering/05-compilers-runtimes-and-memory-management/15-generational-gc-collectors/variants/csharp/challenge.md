Implement `GenerationalGc` in C# simulating Gen 0, Gen 1, Gen 2 lifetimes, write-barrier remembered sets, and minor vs. major collections:

- **Records**:
  - `GenerationalGcConfig(int EdenCapacityBytes, int PromotionAge)` (`1..100,000,000`, `1..10`).
  - `MinorCollectResult(int ReclaimedCount, int ReclaimedBytes, int PromotedCount, IReadOnlyList<string> PromotedIds, int RememberedRootsScanned)`
  - `MajorCollectResult(int ReclaimedCount, int ReclaimedBytes, int LiveCount, int LiveBytes)`
  - `GenerationalStats(int Gen0Count, int Gen1Count, int Gen2Count, int RememberedSetSize, int MinorCollections, int MajorCollections, int TotalPromotions)`
- **Methods**: `Allocate`, `AddRoot`, `RemoveRoot`, `AddReference` (write barrier sets Gen 2 -> young remembered entry), `RemoveReference`, `MinorCollect` (traces only `Gen < 2` from young roots + remembered set, increments age and promotes at `PromotionAge`, keeps Gen 2 untouched), `MajorCollect`, `Stats`.
