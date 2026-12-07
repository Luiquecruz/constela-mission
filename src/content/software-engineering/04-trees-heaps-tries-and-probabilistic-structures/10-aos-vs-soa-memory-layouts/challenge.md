Implement `compareAosVsSoa(config: LayoutConfig): LayoutComparison` in TypeScript to simulate cache-line transfers, bandwidth utilization, and AMAT across AoS vs. SoA layouts:

- `config`: `{ recordCount, hotFieldBytes, coldFieldsBytes, lineSizeBytes, l1HitNs, ramLatencyNs }`.
- Validation:
  - `recordCount` in integer `0..100_000`.
  - `lineSizeBytes`: positive power-of-two safe integer.
  - `hotFieldBytes`: safe integer `1..lineSizeBytes`; `coldFieldsBytes`: non-negative safe integer; `recordCount * (hotFieldBytes + coldFieldsBytes)` safe integer.
  - `l1HitNs`: finite `> 0`; `ramLatencyNs`: finite `>= 0`.
- Single-line streaming model for `i = 0 .. recordCount - 1`:
  - AoS reads address `i * (hotFieldBytes + coldFieldsBytes)`.
  - SoA reads address `i * hotFieldBytes`.
  - For each layout compute `lineTransfers`, `coalescedHits`, `bytesTransferred = lineTransfers * lineSizeBytes`, `usefulBytes = recordCount * hotFieldBytes`, `cacheUtilization = bytesTransferred === 0 ? 0 : usefulBytes / bytesTransferred`, `totalLatencyNs = recordCount * l1HitNs + lineTransfers * ramLatencyNs`, and `amatNs = recordCount === 0 ? 0 : totalLatencyNs / recordCount`.
- Ratios:
  - `lineReductionRatio = soa.lineTransfers === 0 ? 1 : aos.lineTransfers / soa.lineTransfers`
  - `latencySpeedupRatio = soa.totalLatencyNs === 0 ? 1 : aos.totalLatencyNs / soa.totalLatencyNs`
