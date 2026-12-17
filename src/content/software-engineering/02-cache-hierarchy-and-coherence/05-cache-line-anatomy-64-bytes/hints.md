Remember that `byteLength === 0` touches zero cache lines, while non-empty spans include bytes from `startAddress` up to `startAddress + byteLength - 1` inclusive.

---

To check whether `lineSizeBytes` is a positive power of two in JavaScript without 32-bit bitwise truncation, verify `Number.isSafeInteger(n) && n >= 1` and check `(n & (n - 1)) === 0` for values within 31 bits or repeatedly divide even values down to `1`.

---

In `countLineTransfers`, keep a `prevLine: number | null = null` cursor and validate every index `0 .. addresses.length - 1` (using `!(i in addresses)` to catch sparse array holes) before updating `lineTransfers` or `coalescedHits`.
