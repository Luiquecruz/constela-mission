#nullable enable

public record ReplacementSummary(int Hits, int Misses, int Evictions, IReadOnlyList<int> ResidentTags);

public static class CacheReplacement
{
    public static ReplacementSummary Simulate(IReadOnlyList<int> tags, int ways, string policy)
    {
        // TODO: validate inputs and simulate LRU vs FIFO replacement
        return new ReplacementSummary(0, 0, 0, Array.Empty<int>());
    }
}
