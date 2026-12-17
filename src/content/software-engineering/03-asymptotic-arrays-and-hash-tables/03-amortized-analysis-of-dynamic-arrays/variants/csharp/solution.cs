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
    private const int MaxLimit = 1_000_000;

    private static void ValidateArgs(int appendCount, int initialCapacity, double growthFactor)
    {
        if (appendCount < 0 || appendCount > MaxLimit)
        {
            throw new ArgumentOutOfRangeException(nameof(appendCount), "Append count must be between 0 and 1,000,000.");
        }
        if (initialCapacity < 1 || initialCapacity > MaxLimit)
        {
            throw new ArgumentOutOfRangeException(nameof(initialCapacity), "Initial capacity must be between 1 and 1,000,000.");
        }
        if (!double.IsFinite(growthFactor) || growthFactor <= 1.0)
        {
            throw new ArgumentOutOfRangeException(nameof(growthFactor), "Growth factor must be finite and greater than 1.");
        }
    }

    public static AmortizedSummary SimulateAmortizedAppends(
        int appendCount,
        int initialCapacity = 1,
        double growthFactor = 2.0)
    {
        ValidateArgs(appendCount, initialCapacity, growthFactor);

        int size = 0;
        int capacity = initialCapacity;
        long totalWrites = 0;
        int resizeCount = 0;
        int maxSingleAppendCost = 0;

        for (int i = 0; i < appendCount; i++)
        {
            int stepCost = 1;
            if (size == capacity)
            {
                capacity = Math.Max(capacity + 1, (int)Math.Floor(capacity * growthFactor));
                stepCost = size + 1;
                resizeCount++;
            }
            size++;
            totalWrites += stepCost;
            if (stepCost > maxSingleAppendCost)
            {
                maxSingleAppendCost = stepCost;
            }
        }

        double amortizedCost = appendCount == 0 ? 0.0 : (double)totalWrites / appendCount;
        return new AmortizedSummary(size, capacity, totalWrites, resizeCount, maxSingleAppendCost, amortizedCost);
    }

    public static AccountingResult AccountingBalance(
        int appendCount,
        double creditPerAppend,
        int initialCapacity = 1)
    {
        ValidateArgs(appendCount, initialCapacity, 2.0);
        if (!double.IsFinite(creditPerAppend) || creditPerAppend < 0.0)
        {
            throw new ArgumentOutOfRangeException(nameof(creditPerAppend), "Credit per append must be non-negative and finite.");
        }

        int size = 0;
        int capacity = initialCapacity;
        double balance = 0.0;
        double minBalance = 0.0;

        for (int i = 0; i < appendCount; i++)
        {
            int stepCost = 1;
            if (size == capacity)
            {
                capacity = checked(capacity * 2);
                stepCost = size + 1;
            }
            size++;
            balance += creditPerAppend - stepCost;
            if (balance < minBalance)
            {
                minBalance = balance;
            }
        }

        return new AccountingResult(minBalance, balance, minBalance >= 0.0);
    }
}
