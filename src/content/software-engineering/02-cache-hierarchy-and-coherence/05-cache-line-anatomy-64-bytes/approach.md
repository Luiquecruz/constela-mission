1. Write a shared helper to validate positive power-of-two `lineSizeBytes` and non-negative safe-integer addresses.
2. Implement `cacheLineIndex` with integer division (`Math.floor(byteAddress / lineSizeBytes)`).
3. In `measureSpanLines`, handle `byteLength === 0` first, verify the exclusive end `startAddress + byteLength` stays a safe integer, then subtract the start line index from the last byte's line index and add `1`.
4. In `countLineTransfers`, iterate with an index loop over `addresses`, reject sparse holes or invalid addresses, and count a transfer whenever the computed line index changes from the previous access.
