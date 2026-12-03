Console.WriteLine(BitMath.ToTwosComplement(-5, 8));
Console.WriteLine(BitMath.WrappingAddSigned(120, 20, 8));
Console.WriteLine(BitMath.AuditFloatLedger([100, 250, 500]));

public record SignedAddResult(int Result, bool Overflow);
public record LedgerAudit(int ExactCents, bool HasDrift);

public static class BitMath
{
    private static (long Min, long Max, long Half, long Modulus) SignedBounds(int bits)
    {
        if (bits < 2 || bits > 32)
        {
            throw new ArgumentOutOfRangeException(nameof(bits), $"bits must be between 2 and 32, got {bits}");
        }
        long half = 1L << (bits - 1);
        return (-half, half - 1, half, half * 2);
    }

    private static void ValidateSignedInRange(int value, long min, long max, string paramName)
    {
        if (value < min || value > max)
        {
            throw new ArgumentOutOfRangeException(paramName, $"{paramName} ({value}) is outside [{min}, {max}]");
        }
    }

    public static string ToTwosComplement(int value, int bits)
    {
        var (min, max, _, modulus) = SignedBounds(bits);
        ValidateSignedInRange(value, min, max, nameof(value));
        long unsignedVal = value < 0 ? modulus + value : value;
        return Convert.ToString(unsignedVal, 2).PadLeft(bits, '0');
    }

    public static int FromTwosComplement(string bitString)
    {
        if (string.IsNullOrEmpty(bitString) || bitString.Length < 2 || bitString.Length > 32)
        {
            throw new ArgumentException("bitString must be 2 to 32 characters long", nameof(bitString));
        }
        foreach (char ch in bitString)
        {
            if (ch != '0' && ch != '1')
            {
                throw new ArgumentException("bitString must contain only '0' and '1'", nameof(bitString));
            }
        }
        var (_, _, _, modulus) = SignedBounds(bitString.Length);
        long raw = Convert.ToInt64(bitString, 2);
        return (int)(bitString[0] == '1' ? raw - modulus : raw);
    }

    public static SignedAddResult WrappingAddSigned(int a, int b, int bits)
    {
        var (min, max, half, modulus) = SignedBounds(bits);
        ValidateSignedInRange(a, min, max, nameof(a));
        ValidateSignedInRange(b, min, max, nameof(b));
        long wrapped = (((long)a + b) % modulus + modulus) % modulus;
        int result = (int)(wrapped >= half ? wrapped - modulus : wrapped);
        bool overflow = (a >= 0 && b >= 0 && result < 0) || (a < 0 && b < 0 && result >= 0);
        return new SignedAddResult(result, overflow);
    }

    public static LedgerAudit AuditFloatLedger(IReadOnlyList<int> centsList)
    {
        ArgumentNullException.ThrowIfNull(centsList);
        int exactCents = 0;
        double naive = 0.0;
        foreach (int cents in centsList)
        {
            checked
            {
                exactCents += cents;
            }
            naive += cents / 100.0;
        }
        bool hasDrift = Math.Abs(naive * 100.0 - exactCents) > 1e-9;
        return new LedgerAudit(exactCents, hasDrift);
    }
}
