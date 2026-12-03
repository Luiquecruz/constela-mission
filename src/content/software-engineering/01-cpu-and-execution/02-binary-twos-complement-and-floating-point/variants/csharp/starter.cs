Console.WriteLine(BitMath.ToTwosComplement(-5, 8));
Console.WriteLine(BitMath.WrappingAddSigned(120, 20, 8));
Console.WriteLine(BitMath.AuditFloatLedger([100, 250, 500]));

public record SignedAddResult(int Result, bool Overflow);
public record LedgerAudit(int ExactCents, bool HasDrift);

public static class BitMath
{
    public static string ToTwosComplement(int value, int bits)
    {
        // TODO: validate bits (2..32) and signed range, then encode negative values in two's complement
        return value < 0 ? "" : Convert.ToString(value, 2).PadLeft(bits, '0');
    }

    public static int FromTwosComplement(string bitString)
    {
        // TODO: validate bitString (length 2..32, only '0' and '1') and subtract 2^bits when sign bit is '1'
        return Convert.ToInt32(bitString, 2);
    }

    public static SignedAddResult WrappingAddSigned(int a, int b, int bits)
    {
        // TODO: wrap (long)a + b modulo 2^bits into signed [min, max] and detect same-sign overflow
        _ = bits;
        return new SignedAddResult(a + b, false);
    }

    public static LedgerAudit AuditFloatLedger(IReadOnlyList<int> centsList)
    {
        // TODO: compute exactCents and compare against sequential naive += cents / 100.0 sum
        return new LedgerAudit(centsList.Sum(), false);
    }
}
