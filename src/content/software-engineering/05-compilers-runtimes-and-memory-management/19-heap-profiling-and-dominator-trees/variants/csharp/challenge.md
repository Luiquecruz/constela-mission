Implement `HeapProfiler.AnalyzeHeapSnapshot(HeapSnapshot snapshot)` in C# to compute exact dominator trees and retained sizes:

- **Records**:
  - `SnapshotNodeInput(string Id, int SizeBytes, IReadOnlyList<string> Refs)`
  - `HeapSnapshot(IReadOnlyList<string> Roots, IReadOnlyList<SnapshotNodeInput> Nodes)`
  - `DominatorNodeReport(string Id, int ShallowBytes, long RetainedBytes, string? ImmediateDominator)`
  - `HeapAnalysisResult(int ReachableCount, long TotalReachableBytes, IReadOnlyList<DominatorNodeReport> Nodes)`
- **Rules**: Validate unique non-whitespace `Id`, `0 <= SizeBytes <= 100,000,000`, all roots & refs exist in `Nodes`. Compute reachable subgraph from `Roots`, solve exact immediate dominators anchored at virtual `SUPER_ROOT`, fold `RetainedBytes` (`long`) bottom-up along the dominator tree (`ImmediateDominator` is `null` when directly dominated by `SUPER_ROOT`), and return nodes sorted by `RetainedBytes` descending then `Id` ordinal ascending.
