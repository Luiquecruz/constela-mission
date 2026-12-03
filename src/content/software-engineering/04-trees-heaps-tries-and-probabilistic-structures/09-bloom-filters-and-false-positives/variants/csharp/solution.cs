#nullable enable
using System.Text;

public record BloomParams(int BitCount, int HashCount);

public sealed class BloomFilter
{
    private const int MaxBits = 1_000_000;
    private const int MaxHashes = 16;
    private readonly int _bitCount;
    private readonly int _hashCount;
    private readonly byte[] _bytes;
    private int _setBits;
    private int _insertedCount;

    public BloomFilter(int bitCount, int hashCount)
    {
        if (bitCount < 8 || bitCount > MaxBits)
        {
            throw new ArgumentOutOfRangeException(nameof(bitCount), "BitCount must be between 8 and 1,000,000.");
        }
        if (hashCount < 1 || hashCount > MaxHashes)
        {
            throw new ArgumentOutOfRangeException(nameof(hashCount), "HashCount must be between 1 and 16.");
        }
        _bitCount = bitCount;
        _hashCount = hashCount;
        _bytes = new byte[(bitCount + 7) / 8];
    }

    private static uint Fnv1aSeeded(byte[] raw, uint seed)
    {
        uint h = 0x811c9dc5u ^ seed;
        unchecked
        {
            foreach (byte b in raw)
            {
                h ^= b;
                h *= 0x01000193u;
            }
        }
        return h;
    }

    private static uint Fmix32(uint h)
    {
        unchecked
        {
            h ^= h >> 16;
            h *= 0x85ebca6bu;
            h ^= h >> 13;
            h *= 0xc2b2ae35u;
            h ^= h >> 16;
        }
        return h;
    }

    private (ulong H1, ulong H2) PairHashes(string key)
    {
        ArgumentNullException.ThrowIfNull(key);
        byte[] raw = Encoding.UTF8.GetBytes(key);
        uint h1 = Fmix32(Fnv1aSeeded(raw, 0u));
        uint h2 = Fmix32(Fnv1aSeeded(raw, 0x9e3779b9u)) | 1u;
        return (h1, h2);
    }

    public void Add(string key)
    {
        var (h1, h2) = PairHashes(key);
        for (int i = 0; i < _hashCount; i++)
        {
            int bitIdx = (int)((h1 + (ulong)i * h2) % (ulong)_bitCount);
            int byteIdx = bitIdx / 8;
            byte mask = (byte)(1 << (bitIdx % 8));
            if ((_bytes[byteIdx] & mask) == 0)
            {
                _bytes[byteIdx] |= mask;
                _setBits++;
            }
        }
        _insertedCount++;
    }

    public bool MightContain(string key)
    {
        var (h1, h2) = PairHashes(key);
        for (int i = 0; i < _hashCount; i++)
        {
            int bitIdx = (int)((h1 + (ulong)i * h2) % (ulong)_bitCount);
            int byteIdx = bitIdx / 8;
            byte mask = (byte)(1 << (bitIdx % 8));
            if ((_bytes[byteIdx] & mask) == 0)
            {
                return false;
            }
        }
        return true;
    }

    public double FillRatio() => (double)_setBits / _bitCount;

    public double EstimatedFalsePositiveRate()
    {
        if (_insertedCount == 0)
        {
            return 0.0;
        }
        return Math.Pow(1.0 - Math.Exp((-_hashCount * (double)_insertedCount) / _bitCount), _hashCount);
    }
}

public static class BloomMath
{
    private const int MaxExpectedItems = 10_000_000;
    private static readonly double Ln2 = Math.Log(2.0);

    public static BloomParams OptimalBloomParams(int expectedItems, double targetFpRate)
    {
        if (expectedItems < 1 || expectedItems > MaxExpectedItems)
        {
            throw new ArgumentOutOfRangeException(nameof(expectedItems), "ExpectedItems must be between 1 and 10,000,000.");
        }
        if (!double.IsFinite(targetFpRate) || targetFpRate <= 0.0 || targetFpRate >= 1.0)
        {
            throw new ArgumentOutOfRangeException(nameof(targetFpRate), "TargetFpRate must be in (0, 1).");
        }
        int bitCount = Math.Max(8, (int)Math.Ceiling(-(expectedItems * Math.Log(targetFpRate)) / (Ln2 * Ln2)));
        int hashCount = Math.Max(1, Math.Min(16, (int)Math.Round(((double)bitCount / expectedItems) * Ln2, MidpointRounding.AwayFromZero)));
        return new BloomParams(bitCount, hashCount);
    }
}
