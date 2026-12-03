#nullable enable

public record CacheLevel(string Name, double HitTimeNs, double MissRate);
public record LatencyContribution(string Name, double ContributionNs);
public record AmatReport(double AmatNs, IReadOnlyList<LatencyContribution> Breakdown);

public static class AmatCalculator
{
    public static AmatReport Compute(IReadOnlyList<CacheLevel> levels, double ramLatencyNs)
    {
        ArgumentNullException.ThrowIfNull(levels);
        if (levels.Count == 0)
        {
            throw new ArgumentException("Levels must be non-empty.", nameof(levels));
        }
        if (!double.IsFinite(ramLatencyNs) || ramLatencyNs < 0.0)
        {
            throw new ArgumentOutOfRangeException(nameof(ramLatencyNs), "RAM latency must be finite and non-negative.");
        }

        double reach = 1.0;
        double amatNs = 0.0;
        var breakdown = new List<LatencyContribution>(levels.Count + 1);

        foreach (CacheLevel level in levels)
        {
            ArgumentNullException.ThrowIfNull(level);
            if (string.IsNullOrWhiteSpace(level.Name))
            {
                throw new ArgumentException("Level name must be non-empty.", nameof(levels));
            }
            if (!double.IsFinite(level.HitTimeNs) || level.HitTimeNs < 0.0)
            {
                throw new ArgumentOutOfRangeException(nameof(levels), "Hit time must be finite and non-negative.");
            }
            if (!double.IsFinite(level.MissRate) || level.MissRate < 0.0 || level.MissRate > 1.0)
            {
                throw new ArgumentOutOfRangeException(nameof(levels), "Miss rate must be between 0 and 1.");
            }

            double contribution = reach * level.HitTimeNs;
            breakdown.Add(new LatencyContribution(level.Name, contribution));
            amatNs += contribution;
            reach *= level.MissRate;
        }

        double ramContribution = reach * ramLatencyNs;
        breakdown.Add(new LatencyContribution("RAM", ramContribution));
        amatNs += ramContribution;

        return new AmatReport(amatNs, breakdown);
    }
}
