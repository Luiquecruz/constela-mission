Avoid `1 << bits` in JavaScript because bitwise shifts operate on signed 32-bit integers (`1 << 31` becomes negative and `1 << 32` wraps to `1`). Use `2 ** (bits - 1)` and `2 ** bits` instead.
---
For negative values in `toTwosComplement`, add `2 ** bits` to `value` so the unsigned representation in `[0, 2^bits - 1]` gives the exact two's complement bit pattern when formatted with `.toString(2).padStart(bits, '0')`.
---
In `wrappingAddSigned`, compute the wrapped unsigned value via `(((a + b) % modulus) + modulus) % modulus` where `modulus = 2 ** bits`, convert values `>= 2 ** (bits - 1)` back to negative by subtracting `modulus`, and flag `overflow` when `(a >= 0 && b >= 0 && result < 0) || (a < 0 && b < 0 && result >= 0)`.
---
In `auditFloatLedger`, check `Number.isSafeInteger` on every entry and on `exactCents` after adding so large totals never silently lose precision, accumulate `naive += cents / 100` in the same loop, then compare `Math.abs(naive * 100 - exactCents) > 1e-9`.
