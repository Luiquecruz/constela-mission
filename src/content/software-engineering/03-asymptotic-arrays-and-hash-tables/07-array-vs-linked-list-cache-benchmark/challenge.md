Implement `compareTraversalLocality` in TypeScript to compare cache-line streaming transfers and AMAT between a contiguous array and a scattered linked list:

`compareTraversalLocality(config: TraversalConfig): LocalityComparison`
- `config` contains `{ itemCount, arrayElementBytes, linkedNodeAddresses, lineSizeBytes, l1HitNs, ramLatencyNs }`.
- Contiguous array trace generates `itemCount` sequential byte addresses `[0, arrayElementBytes, 2 * arrayElementBytes, ...]`.
- Linked list trace uses `linkedNodeAddresses`.
- Under the single-line streaming model for a trace:
  - Track `prevLine: number | null = null`.
  - For each address `addr`, `line = Math.floor(addr / lineSizeBytes)`. If `prevLine === null || line !== prevLine`, increment `lineTransfers` and set `prevLine = line`; else increment `coalescedHits`.
  - `totalLatencyNs = accesses * l1HitNs + lineTransfers * ramLatencyNs`
  - `amatNs = accesses === 0 ? 0 : totalLatencyNs / accesses`
- `speedupRatio = arrayResult.totalLatencyNs === 0 ? 1 : linkedListResult.totalLatencyNs / arrayResult.totalLatencyNs`.
- Reject non-object/null config, `itemCount` outside `0..100_000`, `linkedNodeAddresses` that is not a dense array of length `itemCount` containing non-negative safe integers, `arrayElementBytes < 1`, non-power-of-two `lineSizeBytes`, `l1HitNs <= 0`, or `ramLatencyNs < 0` (must be finite).
