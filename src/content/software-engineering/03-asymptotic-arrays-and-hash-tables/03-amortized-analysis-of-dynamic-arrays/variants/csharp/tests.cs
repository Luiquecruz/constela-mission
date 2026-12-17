using Dojo;

public static class AmortizedAnalysisTests
{
    // beginner mistake: omitting existing element copies during resize and charging only one write per append
    [Test("accounts for geometric growth copies and amortized cost")]
    public static void AccountsForGeometricGrowthCopies()
    {
        var result = AmortizedAnalysis.SimulateAmortizedAppends(8, 1, 2.0);
        Assert.Equal(8, result.FinalSize);
        Assert.Equal(8, result.FinalCapacity);
        Assert.Equal(15L, result.TotalWrites);
        Assert.Equal(3, result.ResizeCount);
        Assert.Equal(5, result.MaxSingleAppendCost);
        Assert.Equal(1.875, result.AmortizedCost, 1e-9);
    }

    [Test("computes accounting credit balance across resizing spikes")]
    public static void ComputesAccountingCreditBalance()
    {
        var sufficient = AmortizedAnalysis.AccountingBalance(16, 3.0, 1);
        Assert.Equal(0.0, sufficient.MinBalance, 1e-9);
        Assert.Equal(17.0, sufficient.FinalBalance, 1e-9);
        Assert.Equal(true, sufficient.IsSufficient);

        var insufficient = AmortizedAnalysis.AccountingBalance(16, 2.0, 1);
        Assert.Equal(-6.0, insufficient.MinBalance, 1e-9);
        Assert.Equal(1.0, insufficient.FinalBalance, 1e-9);
        Assert.Equal(false, insufficient.IsSufficient);
    }

    [Test("handles empty appends and fractional growth factors")]
    public static void HandlesEmptyAndFractionalGrowth()
    {
        var empty = AmortizedAnalysis.SimulateAmortizedAppends(0, 4, 2.0);
        Assert.Equal(new AmortizedSummary(0, 4, 0L, 0, 0, 0.0), empty);

        var fractional = AmortizedAnalysis.SimulateAmortizedAppends(6, 2, 1.5);
        Assert.Equal(6, fractional.FinalCapacity);
        Assert.Equal(15L, fractional.TotalWrites);
        Assert.Equal(3, fractional.ResizeCount);
        Assert.Equal(2.5, fractional.AmortizedCost, 1e-9);
    }

    [Test("rejects invalid counts, capacities, and non growing factors")]
    public static void RejectsInvalidArguments()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => AmortizedAnalysis.SimulateAmortizedAppends(-1));
        Assert.Throws<ArgumentOutOfRangeException>(() => AmortizedAnalysis.SimulateAmortizedAppends(5, 0));
        Assert.Throws<ArgumentOutOfRangeException>(() => AmortizedAnalysis.SimulateAmortizedAppends(5, 1, 1.0));
        Assert.Throws<ArgumentOutOfRangeException>(() => AmortizedAnalysis.AccountingBalance(5, -1.0));
    }
}
