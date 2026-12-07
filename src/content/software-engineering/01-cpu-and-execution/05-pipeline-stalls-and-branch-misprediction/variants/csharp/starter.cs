Console.WriteLine(BranchPredictor.Simulate([true, true, true, false, true], "two-bit", 4));

public record BranchSimulationResult(int TotalBranches, int Mispredictions, int PenaltyCycles, double Accuracy);

public static class BranchPredictor
{
    public static BranchSimulationResult Simulate(IReadOnlyList<bool> outcomes, string mode, int penaltyCycles)
    {
        // TODO: validate outcomes, mode, and non-negative penaltyCycles
        // TODO: implement "always-taken", "always-not-taken", and two-bit saturating counter (0..3, init 1)
        _ = mode;
        _ = penaltyCycles;
        int totalBranches = outcomes.Count;
        return new BranchSimulationResult(totalBranches, 0, 0, 1.0);
    }
}
