1. Validate all configuration fields: bounded `itemCount`, dense `linkedNodeAddresses` matching `itemCount`, positive `arrayElementBytes`, positive power-of-two `lineSizeBytes`, finite `l1HitNs > 0`, and `ramLatencyNs >= 0`.
2. Write one shared streaming simulator helper accepting a trace (or generator function) and computing `lineTransfers`, `coalescedHits`, `totalLatencyNs`, and `amatNs`.
3. Evaluate both the generated contiguous trace and `linkedNodeAddresses`, then compute `speedupRatio` safely handling zero-access inputs.
