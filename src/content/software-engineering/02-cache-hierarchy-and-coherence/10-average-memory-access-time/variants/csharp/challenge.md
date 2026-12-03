Implement `CacheLevel`, `LatencyContribution`, `AmatReport`, and `AmatCalculator` in C#:

```csharp
public record CacheLevel(string Name, double HitTimeNs, double MissRate);
public record LatencyContribution(string Name, double ContributionNs);
public record AmatReport(double AmatNs, IReadOnlyList<LatencyContribution> Breakdown);

public static class AmatCalculator
{
    public static AmatReport Compute(IReadOnlyList<CacheLevel> levels, double ramLatencyNs)
}
```

- Validates non-null non-empty `levels`, non-null level entries with non-whitespace `Name`, finite non-negative latencies (`double.IsFinite`), and finite `MissRate` in `[0, 1]`.
- Accumulates `reach * level.HitTimeNs` per tier, scales `reach *= level.MissRate`, appends `new LatencyContribution("RAM", reach * ramLatencyNs)`, and returns `AmatReport`.
