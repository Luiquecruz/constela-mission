Implement `TraversalLocalitySimulator.CompareTraversalLocality(TraversalConfig config)` in C# to compare cache-line streaming transfers and AMAT between contiguous arrays and scattered linked lists:

- `TraversalConfig(int ItemCount, int ArrayElementBytes, IReadOnlyList<long> LinkedNodeAddresses, int LineSizeBytes, double L1HitNs, double RamLatencyNs)`
- `LocalityMetrics(int Accesses, int LineTransfers, int CoalescedHits, double TotalLatencyNs, double AmatNs)`
- `LocalityComparison(LocalityMetrics ArrayResult, LocalityMetrics LinkedListResult, double SpeedupRatio)`
- Contiguous trace addresses are `[0, ArrayElementBytes, 2 * ArrayElementBytes, ...]`.
- Under single-line streaming, every address changing aligned line index (`addr / LineSizeBytes`) triggers a `LineTransfer`, otherwise a `CoalescedHit`.
- `TotalLatencyNs = Accesses * L1HitNs + LineTransfers * RamLatencyNs`, `AmatNs = Accesses == 0 ? 0.0 : TotalLatencyNs / Accesses`.
- Validates `config` non-null, `0 <= ItemCount <= 100_000`, `LinkedNodeAddresses.Count == ItemCount`, non-negative addresses, positive `ArrayElementBytes`, power-of-two `LineSizeBytes`, finite `L1HitNs > 0`, and `RamLatencyNs >= 0`.
