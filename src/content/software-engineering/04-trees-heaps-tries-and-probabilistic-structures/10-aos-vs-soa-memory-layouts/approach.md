1. Validate `config` bounds (`0..100_000` records, `1 <= hotFieldBytes <= lineSizeBytes`, `coldFieldsBytes >= 0`, power-of-two `lineSizeBytes`, finite latencies).
2. Implement one streaming simulator helper taking `stride` and returning `{ accesses, lineTransfers, coalescedHits, bytesTransferred, usefulBytes, cacheUtilization, totalLatencyNs, amatNs }`.
3. Compute both AoS and SoA results alongside `lineReductionRatio` and `latencySpeedupRatio`.
