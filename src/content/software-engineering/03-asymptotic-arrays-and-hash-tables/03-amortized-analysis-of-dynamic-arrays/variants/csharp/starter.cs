#nullable enable

public record AmortizedSummary(
    int FinalSize,
    int FinalCapacity,
    long TotalWrites,
    int ResizeCount,
    int MaxSingleAppendCost,
    double AmortizedCost
);

public record AccountingResult(
    double MinBalance,
    double FinalBalance,
    bool IsSufficient
);

public static class AmortizedAnalysis
{
    public static AmortizedSummary SimulateAmortizedAppends(
        int appendCount,
        int initialCapacity = 1,
        double growthFactor = 2.0)
    {
        // TODO: validate arguments, simulate geometric resizes with copy writes, and return AmortizedSummary
        return new AmortizedSummary(0, 0, 0L, 0, 0, 0.0);
    }

    public static AccountingResult AccountingBalance(
        int appendCount,
        double creditPerAppend,
        int initialCapacity = 1)
    {
        // TODO: simulate doubling resizes while tracking credit balance and minimum balance
        return new AccountingResult(-1.0, -1.0, false);
    }
}
