Implement fixed-width two's complement conversion, wrapping signed addition, and floating-point drift detection for a ledger audit.

```csharp
public record SignedAddResult(int Result, bool Overflow);
public record LedgerAudit(int ExactCents, bool HasDrift);

public static class BitMath
{
    public static string ToTwosComplement(int value, int bits);
    public static int FromTwosComplement(string bitString);
    public static SignedAddResult WrappingAddSigned(int a, int b, int bits);
    public static LedgerAudit AuditFloatLedger(IReadOnlyList<int> centsList);
}
```

Rules for every method:

- **Bit width bounds:** `bits` must be between `2` and `32` inclusive; throw `ArgumentOutOfRangeException` (or `ArgumentException`) otherwise.
- **`ToTwosComplement(value, bits)`:** `value` must fall in the signed range `[-2^(bits - 1), 2^(bits - 1) - 1]`; throw `ArgumentOutOfRangeException` if out of range. Use `long` shifts (`1L << bits`) so 32-bit math does not overflow `int`. Return the exact `bits`-character string of `'0'` and `'1'`.
- **`FromTwosComplement(bitString)`:** `bitString` must be non-null with length between `2` and `32` containing only `'0'` and `'1'`; throw `ArgumentException` otherwise. Decode it as a signed two's complement `int`.
- **`WrappingAddSigned(a, b, bits)`:** `a` and `b` must fall within the signed `bits` range; throw `ArgumentOutOfRangeException` otherwise. Compute `a + b` using `long` intermediates modulo `2^bits`, decode the wrapped `bits`-bit signed `Result`, and set `Overflow` to `true` when two non-negative operands wrap negative or two negative operands wrap non-negative.
- **`AuditFloatLedger(centsList)`:** sum integer cents inside a `checked` block (`checked { exactCents += cents; }`) so 32-bit `int` overflow throws `OverflowException` instead of silently wrapping, and accumulate a sequential floating-point dollar sum `naive += cents / 100.0`. Set `HasDrift` to `Math.Abs(naive * 100.0 - exactCents) > 1e-9`.
