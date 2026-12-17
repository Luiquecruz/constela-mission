#nullable enable

public record ReplacementSummary(int Hits, int Misses, int Evictions, IReadOnlyList<int> ResidentTags);

public static class CacheReplacement
{
    public static ReplacementSummary Simulate(IReadOnlyList<int> tags, int ways, string policy)
    {
        ArgumentNullException.ThrowIfNull(tags);
        if (ways < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(ways), "Ways must be at least 1.");
        }
        if (policy is not ("lru" or "fifo"))
        {
            throw new ArgumentException("Policy must be \"lru\" or \"fifo\".", nameof(policy));
        }

        int hits = 0;
        int misses = 0;
        int evictions = 0;
        var resident = new List<int>(ways);

        foreach (int tag in tags)
        {
            if (tag < 0)
            {
                throw new ArgumentOutOfRangeException(nameof(tags), "Tags must be non-negative.");
            }
            int index = resident.IndexOf(tag);
            if (index >= 0)
            {
                hits++;
                if (policy == "lru")
                {
                    resident.RemoveAt(index);
                    resident.Add(tag);
                }
            }
            else
            {
                misses++;
                if (resident.Count == ways)
                {
                    resident.RemoveAt(0);
                    evictions++;
                }
                resident.Add(tag);
            }
        }

        return new ReplacementSummary(hits, misses, evictions, resident);
    }
}
