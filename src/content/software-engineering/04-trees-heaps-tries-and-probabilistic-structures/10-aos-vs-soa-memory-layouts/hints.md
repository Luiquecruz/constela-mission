Remember that `bytesTransferred` equals `lineTransfers * lineSizeBytes` (NOT `usefulBytes`), because every cache miss fetches a complete cache line even when only part of that line contains useful data.

---

Use a shared streaming helper parameterized by `stride` (`hotFieldBytes + coldFieldsBytes` for AoS, `hotFieldBytes` for SoA) so both layouts share identical transfer/utilization logic.

---

Guard zero-record cases (`recordCount === 0`) cleanly so `cacheUtilization` and `amatNs` return `0` while `lineReductionRatio` and `latencySpeedupRatio` return `1`.
