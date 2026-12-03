Set `BytesTransferred = (long)lineTransfers * lineSizeBytes` (never `UsefulBytes`) so partial cache-line reads accurately show wasted bandwidth.

---

Share a single helper method taking `stride` (`HotFieldBytes + ColdFieldsBytes` vs `HotFieldBytes`) using `long` multiplication for byte offsets.

---

Return `LineReductionRatio = 1.0` and `LatencySpeedupRatio = 1.0` when `RecordCount == 0`.
