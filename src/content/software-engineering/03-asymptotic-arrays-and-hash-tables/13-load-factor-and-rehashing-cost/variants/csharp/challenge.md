Implement `LoadFactorAnalysis` and its result records in C#:

- `RehashConfig(int InitialCapacity, double MaxLoadFactor, double GrowthFactor = 2.0)`
- `RehashSummary(int UniqueKeys, long FinalCapacity, double FinalLoadFactor, int RehashCount, long TotalRehashedEntries, int MaxSingleRehashEntries)`
- `ExpectedProbeEstimates(double ChainingAvg, double LinearProbingHitAvg, double LinearProbingMissAvg)`
- `RehashSummary LoadFactorAnalysis.SimulateRehashing(IReadOnlyList<string> keys, RehashConfig config)`
- `ExpectedProbeEstimates LoadFactorAnalysis.EstimateExpectedProbes(double loadFactor)` (`0.0 <= loadFactor < 1.0`)
