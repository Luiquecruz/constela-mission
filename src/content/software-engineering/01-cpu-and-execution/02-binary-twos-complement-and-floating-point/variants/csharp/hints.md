Always shift a `long` (`1L << bits`) rather than an `int` (`1 << bits`): in C#, `1 << 31` is negative and `1 << 32` wraps back to `1`.
---
For negative values in `ToTwosComplement`, compute `long unsignedVal = value < 0 ? (1L << bits) + value : value` and format with `Convert.ToString(unsignedVal, 2).PadLeft(bits, '0')`.
---
In `WrappingAddSigned`, reduce `(long)a + b` modulo `1L << bits` into `[0, modulus - 1]`, subtract `modulus` when the wrapped value is `>= (1L << (bits - 1))`, and check whether same-sign operands flipped sign.
---
In `AuditFloatLedger`, use `checked { exactCents += cents; }` alongside `double naive = 0.0; naive += cents / 100.0;` in a loop so integer overflow throws rather than wrapping silently, then check `Math.Abs(naive * 100.0 - exactCents) > 1e-9`.
