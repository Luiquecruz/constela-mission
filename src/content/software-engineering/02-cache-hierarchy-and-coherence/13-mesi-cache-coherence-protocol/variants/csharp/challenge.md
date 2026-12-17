Implement `CoreOp`, `MesiReport`, and `MesiSimulator` in C# modeling MESI cache coherence transitions for one cache line shared across `coreCount` cores:

```csharp
public record CoreOp(int Core, string Op);
public record MesiReport(IReadOnlyList<string> States, int Invalidations, int Writebacks, int BusTransactions);

public static class MesiSimulator
{
    public static MesiReport Simulate(int coreCount, IReadOnlyList<CoreOp> ops)
}
```

- Validates `coreCount >= 1`, non-null `ops`, non-null entries with `0 <= Core < coreCount`, and `Op` equal to `"read"` or `"write"`.
- Initializes all cores to `"I"`, `Invalidations = 0`, `Writebacks = 0`, `BusTransactions = 0`, and applies exact MESI transitions (`E -> M` silent write upgrade, `Writebacks++` when an `"M"` peer is flushed/invalidated, `Invalidations++` per peer moved to `"I"`).
