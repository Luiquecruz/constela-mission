using Dojo;

public static class DynamicArrayGrowthTests
{
    // beginner mistake: taking floor(capacity * growthFactor) without max(capacity + 1, ...), stalling capacity at 1
    [Test("grows small initial capacities cleanly across fractional factors")]
    public static void GrowsSmallCapacitiesAcrossFractionalFactors()
    {
        var results = DynamicArrayGrowth.CompareGrowthPolicies(10, 1, new[] { 1.5, 2.0 });
        var oneAndHalf = results[0];
        var doubling = results[1];

        Assert.Equal(1.5, oneAndHalf.GrowthFactor, 1e-9);
        Assert.Equal(13L, oneAndHalf.FinalCapacity);
        Assert.Equal(25L, oneAndHalf.TotalCopiedElements);
        Assert.Equal(6, oneAndHalf.ResizeCount);
        Assert.Equal(3L, oneAndHalf.WastedSlots);
        Assert.Equal(3.0 / 13.0, oneAndHalf.WastedRatio, 1e-9);

        Assert.Equal(2.0, doubling.GrowthFactor, 1e-9);
        Assert.Equal(16L, doubling.FinalCapacity);
        Assert.Equal(15L, doubling.TotalCopiedElements);
        Assert.Equal(4, doubling.ResizeCount);
        Assert.Equal(6L, doubling.WastedSlots);
        Assert.Equal(0.375, doubling.WastedRatio, 1e-9);
    }

    [Test("eliminates copies when preallocated capacity fits target size")]
    public static void EliminatesCopiesWithPreallocation()
    {
        Assert.Equal(new PreallocationPlan(0, 0L, 10L), DynamicArrayGrowth.PlanPreallocatedGrowth(10, 10, 2.0));
        Assert.Equal(new PreallocationPlan(2, 12L, 16L), DynamicArrayGrowth.PlanPreallocatedGrowth(10, 4, 2.0));
    }

    [Test("handles zero target size without triggering any resize")]
    public static void HandlesZeroTargetSize()
    {
        var res = DynamicArrayGrowth.CompareGrowthPolicies(0, 4, new[] { 2.0 })[0];
        Assert.Equal(4L, res.FinalCapacity);
        Assert.Equal(0L, res.TotalCopiedElements);
        Assert.Equal(0, res.ResizeCount);
        Assert.Equal(4L, res.WastedSlots);
        Assert.Equal(1.0, res.WastedRatio, 1e-9);
    }

    [Test("rejects empty policy lists, invalid counts, and non growing factors")]
    public static void RejectsInvalidInputs()
    {
        Assert.Throws<ArgumentException>(() => DynamicArrayGrowth.CompareGrowthPolicies(10, 1, Array.Empty<double>()));
        Assert.Throws<ArgumentOutOfRangeException>(() => DynamicArrayGrowth.CompareGrowthPolicies(-1, 1, new[] { 2.0 }));
        Assert.Throws<ArgumentOutOfRangeException>(() => DynamicArrayGrowth.CompareGrowthPolicies(10, 0, new[] { 2.0 }));
        Assert.Throws<ArgumentOutOfRangeException>(() => DynamicArrayGrowth.CompareGrowthPolicies(10, 1, new[] { 1.0 }));
        Assert.Throws<ArgumentOutOfRangeException>(() => DynamicArrayGrowth.PlanPreallocatedGrowth(10, 0, 2.0));
    }
}
