using Dojo;

public static class BitMathTests
{
    [Test("encodes negative and positive values in two's complement")]
    public static void EncodesTwosComplement()
    {
        Assert.Equal("0101", BitMath.ToTwosComplement(5, 4));
        Assert.Equal("11111111", BitMath.ToTwosComplement(-1, 8));
        Assert.Equal("10000000", BitMath.ToTwosComplement(-128, 8));
        Assert.Equal("10000000000000000000000000000000", BitMath.ToTwosComplement(-2147483648, 32));
    }

    [Test("decodes signed bit strings including the minimum value")]
    public static void DecodesTwosComplement()
    {
        Assert.Equal(127, BitMath.FromTwosComplement("01111111"));
        Assert.Equal(-1, BitMath.FromTwosComplement("11111111"));
        Assert.Equal(-128, BitMath.FromTwosComplement("10000000"));
        Assert.Equal(-2147483648, BitMath.FromTwosComplement("10000000000000000000000000000000"));
    }

    [Test("rejects values outside the signed bit width")]
    public static void RejectsOutOfBounds()
    {
        Assert.Throws<ArgumentException>(() => BitMath.ToTwosComplement(128, 8));
        Assert.Throws<ArgumentException>(() => BitMath.ToTwosComplement(-129, 8));
        Assert.Throws<ArgumentException>(() => BitMath.ToTwosComplement(0, 1));
        Assert.Throws<ArgumentException>(() => BitMath.ToTwosComplement(0, 33));
        Assert.Throws<ArgumentException>(() => BitMath.FromTwosComplement("1"));
        Assert.Throws<ArgumentException>(() => BitMath.FromTwosComplement("0102"));
        Assert.Throws<ArgumentException>(() => BitMath.WrappingAddSigned(128, 0, 8));
    }

    // beginner mistake: assuming signed integers widen instead of wrapping modulo 2^bits
    [Test("flags signed overflow when two positive integers wrap negative")]
    public static void FlagsSignedOverflow()
    {
        Assert.Equal(new SignedAddResult(-116, true), BitMath.WrappingAddSigned(120, 20, 8));
        Assert.Equal(new SignedAddResult(127, true), BitMath.WrappingAddSigned(-128, -1, 8));
        Assert.Equal(new SignedAddResult(50, false), BitMath.WrappingAddSigned(100, -50, 8));
        Assert.Equal(new SignedAddResult(-2147483648, true), BitMath.WrappingAddSigned(2147483647, 1, 32));
    }

    [Test("detects floating-point drift on decimal ledger sums")]
    public static void DetectsFloatingPointDrift()
    {
        Assert.Equal(new LedgerAudit(850, false), BitMath.AuditFloatLedger([100, 250, 500]));
        var noisyLedger = Enumerable.Repeat(19, 10_000).ToList();
        Assert.Equal(new LedgerAudit(190_000, true), BitMath.AuditFloatLedger(noisyLedger));
        Assert.Throws<OverflowException>(() => BitMath.AuditFloatLedger([int.MaxValue, 1]));
    }
}
