Implement `ReplacementSummary` and `CacheReplacement` in C# modeling replacement inside a single N-way cache set:

```csharp
public record ReplacementSummary(int Hits, int Misses, int Evictions, IReadOnlyList<int> ResidentTags);

public static class CacheReplacement
{
    public static ReplacementSummary Simulate(IReadOnlyList<int> tags, int ways, string policy)
}
```

- Validates non-null `tags`, `ways >= 1`, non-negative entries in `tags`, and `policy` equal to `"lru"` or `"fifo"` (`ArgumentNullException` / `ArgumentOutOfRangeException` / `ArgumentException`).
- On a hit: increments `Hits`; under `"lru"` moves the hit tag to the end of `ResidentTags`; under `"fifo"` preserves order.
- On a miss: increments `Misses`; when `ResidentTags.Count == ways`, removes index `0` and increments `Evictions`, then appends the incoming tag.
