Remember that `byteLength == 0` touches zero cache lines, while non-empty spans include bytes from `startAddress` up to `startAddress + byteLength - 1` inclusive.

---

Validate `lineSizeBytes` with `lineSizeBytes >= 1 && (lineSizeBytes & (lineSizeBytes - 1)) == 0`, and guard `startAddress + byteLength - 1` with `checked(...)` or explicit overflow checks so huge `long` inputs cannot wrap silently.

---

In `CountLineTransfers`, track `long? prevLine = null` and update `lineTransfers` whenever `line != prevLine`, otherwise increment `coalescedHits`.
