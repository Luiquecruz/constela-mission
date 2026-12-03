Implement `LeakDetector.AnalyzeMemoryTraffic(IReadOnlyList<TrafficSnapshot> snapshots, LeakDetectorConfig config)` in C#:

- **Records**:
  - `TrafficNode(string Id, string Tag, int SizeBytes, IReadOnlyList<string> Refs)`
  - `TrafficSnapshot(int Tick, IReadOnlyList<string> Roots, IReadOnlyList<TrafficNode> Nodes)`
  - `LeakDetectorConfig(int MinGrowthTicks, long MinNetGrowthBytes, double MinRetainedSlopeBytesPerTick)`
  - `SuspectTagReport(string Tag, long InitialBytes, long FinalBytes, long NetGrowthBytes, int GrowthTicks, double SlopeBytesPerTick)`
  - `RetainerReport(string Id, string Tag, int FinalShallowBytes, long FinalRetainedBytes, long RetainedGrowthBytes)`
  - `LeakDetectionReport(bool LeakDetected, long NetHeapGrowthBytes, double HeapSlopeBytesPerTick, int ConsecutiveGrowthTicks, IReadOnlyList<SuspectTagReport> SuspectTags, IReadOnlyList<RetainerReport> TopRetainers)`
- **Validation & Computation**: Validate `snapshots.Count >= 2`, strictly increasing `Tick >= 0`, `MinGrowthTicks >= 1`, `MinNetGrowthBytes >= 1`, finite `MinRetainedSlopeBytesPerTick > 0`, unique non-whitespace `Id`/`Tag`, `0 <= SizeBytes <= 100,000,000`, valid `Roots`, and non-dangling `Refs`. Trace root reachability and $O(N)$ immediate dominator retained sizes (`long`) per snapshot; classify growing `SuspectTags` sorted by `SlopeBytesPerTick` desc then `Tag` ordinal asc, and `TopRetainers` sorted by `RetainedGrowthBytes` desc then `Id` ordinal asc.
