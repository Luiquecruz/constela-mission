#nullable enable

public record BloomParams(int BitCount, int HashCount);

public sealed class BloomFilter
{
    public BloomFilter(int bitCount, int hashCount)
    {
        // TODO: validate bounds and allocate packed byte array
    }

    public void Add(string key)
    {
        // TODO: set all hashCount probe bits
    }

    public bool MightContain(string key)
    {
        // TODO: verify all hashCount probe bits are 1
        return false;
    }

    public double FillRatio() => 0.0;
    public double EstimatedFalsePositiveRate() => 0.0;
}

public static class BloomMath
{
    public static BloomParams OptimalBloomParams(int expectedItems, double targetFpRate)
    {
        // TODO: validate inputs and return optimal BloomParams
        return new BloomParams(8, 1);
    }
}
