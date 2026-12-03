Implement `MemoryLayoutSimulator.CompareAosVsSoa(LayoutConfig config)` in C#:

- `LayoutConfig(int RecordCount, int HotFieldBytes, int ColdFieldsBytes, int LineSizeBytes, double L1HitNs, double RamLatencyNs)`
- `LayoutMetrics(int Accesses, int LineTransfers, int CoalescedHits, long BytesTransferred, long UsefulBytes, double CacheUtilization, double TotalLatencyNs, double AmatNs)`
- `LayoutComparison(LayoutMetrics Aos, LayoutMetrics Soa, double LineReductionRatio, double LatencySpeedupRatio)`
- Validates `0 <= RecordCount <= 100_000`, power-of-two `LineSizeBytes`, `1 <= HotFieldBytes <= LineSizeBytes`, `ColdFieldsBytes >= 0`, `RecordCount * (HotFieldBytes + ColdFieldsBytes)` within bounds, and finite `L1HitNs > 0`, `RamLatencyNs >= 0`.
- Single-line streaming model for `i = 0 .. RecordCount - 1`: AoS reads address `i * (HotFieldBytes + ColdFieldsBytes)`; SoA reads address `i * HotFieldBytes`.
- For each layout compute `Accesses = RecordCount`, `LineTransfers`, `CoalescedHits = RecordCount - LineTransfers`, `BytesTransferred = (long)LineTransfers * LineSizeBytes`, `UsefulBytes = (long)RecordCount * HotFieldBytes`, `CacheUtilization = BytesTransferred == 0 ? 0.0 : (double)UsefulBytes / BytesTransferred`, `TotalLatencyNs = RecordCount * L1HitNs + LineTransfers * RamLatencyNs`, and `AmatNs = RecordCount == 0 ? 0.0 : TotalLatencyNs / RecordCount`.
- Ratios return `LineReductionRatio = Soa.LineTransfers == 0 ? 1.0 : (double)Aos.LineTransfers / Soa.LineTransfers` and `LatencySpeedupRatio = Soa.TotalLatencyNs == 0.0 ? 1.0 : Aos.TotalLatencyNs / Soa.TotalLatencyNs` (so `RecordCount = 0` yields zero metrics and ratios of `1.0`).
