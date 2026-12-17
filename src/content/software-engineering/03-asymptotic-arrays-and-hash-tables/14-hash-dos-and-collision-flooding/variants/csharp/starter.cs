#nullable enable

public record HashFloodConfig(int BucketCount, uint? Seed, int MaxBucketThreshold);

public record HashFloodSummary(
    long TotalComparisons,
    int MaxBucketDepth,
    int DegradedBuckets,
    bool QuadraticRisk
);

public static class HashDosDefense
{
    public static uint SeededHash32(string key, uint seed)
    {
        // TODO: compute seeded unsigned 32-bit FNV-1a + fmix32 over UTF-8 bytes
        return 0u;
    }

    public static HashFloodSummary SimulateHashFlood(IReadOnlyList<string> keys, HashFloodConfig config)
    {
        // TODO: simulate unseeded byte-sum collisions vs seeded hash dispersion
        return new HashFloodSummary(0L, 0, 0, false);
    }
}
