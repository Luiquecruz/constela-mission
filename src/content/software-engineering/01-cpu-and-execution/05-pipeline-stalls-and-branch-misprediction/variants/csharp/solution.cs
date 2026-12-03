Console.WriteLine(BranchPredictor.Simulate([true, true, true, false, true], "two-bit", 4));

public record BranchSimulationResult(int TotalBranches, int Mispredictions, int PenaltyCycles, double Accuracy);

public static class BranchPredictor
{
    public static BranchSimulationResult Simulate(IReadOnlyList<bool> outcomes, string mode, int penaltyCycles)
    {
        ArgumentNullException.ThrowIfNull(outcomes);
        if (mode is not ("always-taken" or "always-not-taken" or "two-bit"))
        {
            throw new ArgumentException($"Unknown predictor mode: {mode}", nameof(mode));
        }
        if (penaltyCycles < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(penaltyCycles), "penaltyCycles must be non-negative");
        }

        int mispredictions = 0;
        int state = 1;

        foreach (bool actual in outcomes)
        {
            bool predicted = mode switch
            {
                "always-taken" => true,
                "always-not-taken" => false,
                _ => state >= 2,
            };

            if (predicted != actual)
            {
                mispredictions++;
            }

            if (mode == "two-bit")
            {
                state = actual ? Math.Min(3, state + 1) : Math.Max(0, state - 1);
            }
        }

        int totalBranches = outcomes.Count;
        int totalPenalty = checked(mispredictions * penaltyCycles);
        double accuracy = totalBranches == 0 ? 1.0 : (double)(totalBranches - mispredictions) / totalBranches;

        return new BranchSimulationResult(totalBranches, mispredictions, totalPenalty, accuracy);
    }
}
