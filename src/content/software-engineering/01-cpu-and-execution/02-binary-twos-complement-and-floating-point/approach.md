1. Write a shared validator for `bits` (`Number.isInteger(bits) && bits >= 2 && bits <= 32`) that returns the signed bounds `[-(2 ** (bits - 1)), 2 ** (bits - 1) - 1]`.
2. In `toTwosComplement`, map negative inputs into `[2^(bits - 1), 2^bits - 1]` by adding `2 ** bits`, then pad the base-2 string with leading zeros to length `bits`.
3. In `fromTwosComplement`, verify length `[2, 32]` and `/^[01]+$/`, parse the unsigned integer, and subtract `2 ** bitString.length` whenever the leading bit is `'1'`.
4. In `wrappingAddSigned`, validate `a` and `b` against the bit-width bounds, reduce `a + b` modulo `2 ** bits` into `[0, modulus - 1]`, map values at or above `2 ** (bits - 1)` to negative signed integers, and check whether same-sign inputs flipped sign.
5. In `auditFloatLedger`, verify `Number.isSafeInteger` for every entry and for the running `exactCents` sum alongside sequential `naive += cents / 100`, then compare the scaled difference against `1e-9`.
