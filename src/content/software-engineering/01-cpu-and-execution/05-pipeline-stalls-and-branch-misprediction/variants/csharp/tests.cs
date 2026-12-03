using Dojo;

public static class BranchPredictorTests
{
    [Test("predicts static always-taken and always-not-taken streams")]
    public static void PredictsStaticModes()
    {
        var taken = BranchPredictor.Simulate([true, false, true, true], "always-taken", 3);
        Assert.Equal(new BranchSimulationResult(4, 1, 3, 0.75), taken);

        var notTaken = BranchPredictor.Simulate([true, false, true, true], "always-not-taken", 3);
        Assert.Equal(new BranchSimulationResult(4, 3, 9, 0.25), notTaken);
    }

    [Test("warms up a two-bit predictor on a repeating taken loop")]
    public static void WarmsUpTwoBitPredictor()
    {
        var result = BranchPredictor.Simulate([true, true, true, true], "two-bit", 4);
        Assert.Equal(4, result.TotalBranches);
        Assert.Equal(1, result.Mispredictions);
        Assert.Equal(4, result.PenaltyCycles);
        Assert.Equal(0.75, result.Accuracy, 1e-9);
    }

    // beginner mistake: flipping a dynamic predictor after one contrary outcome instead of using 2-bit hysteresis
    [Test("absorbs a single loop exit without flipping the next prediction")]
    public static void AbsorbsSingleLoopExit()
    {
        var result = BranchPredictor.Simulate([true, true, true, false, true, true], "two-bit", 3);
        Assert.Equal(6, result.TotalBranches);
        Assert.Equal(2, result.Mispredictions);
        Assert.Equal(6, result.PenaltyCycles);
        Assert.Equal(4.0 / 6.0, result.Accuracy, 1e-9);
    }

    [Test("computes total flush penalty cycles and accuracy")]
    public static void ComputesPenaltyAndAccuracy()
    {
        var empty = BranchPredictor.Simulate([], "two-bit", 5);
        Assert.Equal(new BranchSimulationResult(0, 0, 0, 1.0), empty);

        var alternating = BranchPredictor.Simulate([true, false, true, false], "two-bit", 6);
        Assert.Equal(new BranchSimulationResult(4, 4, 24, 0.0), alternating);
    }

    [Test("rejects invalid predictor modes and negative penalties")]
    public static void RejectsInvalidInputs()
    {
        Assert.Throws<ArgumentException>(() => BranchPredictor.Simulate([true], "one-bit", 3));
        Assert.Throws<ArgumentException>(() => BranchPredictor.Simulate([true], "two-bit", -1));
    }
}
