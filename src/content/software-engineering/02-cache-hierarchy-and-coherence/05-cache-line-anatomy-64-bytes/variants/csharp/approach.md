1. Validate `byteAddress >= 0`, `byteLength >= 0`, non-null `addresses`, and positive power-of-two `lineSizeBytes`.
2. Implement `CacheLineIndex` using integer division `byteAddress / lineSizeBytes`.
3. In `MeasureSpanLines`, return `0` when `byteLength == 0`; otherwise use `checked(startAddress + byteLength - 1)` to compute the final byte's line index and subtract the starting line index plus `1`.
4. In `CountLineTransfers`, maintain a nullable `long? prevLine` and tally transfers versus coalesced hits across the sequence.
