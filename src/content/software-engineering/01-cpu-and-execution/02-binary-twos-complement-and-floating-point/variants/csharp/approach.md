1. Write a shared helper using `long` arithmetic (`1L << (bits - 1)` and `1L << bits`) that validates `2 <= bits <= 32` and returns the signed bounds `[min, max]`.
2. In `ToTwosComplement`, validate `value` against `[min, max]`, map negative values by adding `1L << bits`, and format with `Convert.ToString(unsignedVal, 2).PadLeft(bits, '0')`.
3. In `FromTwosComplement`, verify `bitString` is non-null, has length `2..32`, and contains only `'0'` and `'1'`, parse with `Convert.ToInt64(bitString, 2)`, and subtract `1L << bitString.Length` when the leading bit is `'1'`.
4. In `WrappingAddSigned`, validate `a` and `b`, reduce `(long)a + b` modulo `1L << bits` into `[0, modulus - 1]`, convert values `>= 1L << (bits - 1)` back to negative `int`, and set `Overflow` when same-sign operands flip sign.
5. In `AuditFloatLedger`, accumulate `exactCents` inside a `checked` block alongside sequential `double naive += cents / 100.0`, returning `HasDrift = Math.Abs(naive * 100.0 - exactCents) > 1e-9`.
