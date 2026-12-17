#nullable enable

public record CacheLevel(string Name, double HitTimeNs, double MissRate);
public record LatencyContribution(string Name, double ContributionNs);
public record AmatReport(double AmatNs, IReadOnlyList<LatencyContribution> Breakdown);

public static class AmatCalculator
{
    public static AmatReport Compute(IReadOnlyList<CacheLevel> levels, double ramLatencyNs)
    {
        // TODO: validate inputs and compute cumulative AMAT and per-tier breakdown
        return new AmatReport(0.0, Array.Empty<LatencyContribution>());
    }
}
