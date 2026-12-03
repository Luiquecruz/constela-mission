#nullable enable

public record CoreOp(int Core, string Op);
public record MesiReport(IReadOnlyList<string> States, int Invalidations, int Writebacks, int BusTransactions);

public static class MesiSimulator
{
    public static MesiReport Simulate(int coreCount, IReadOnlyList<CoreOp> ops)
    {
        // TODO: validate inputs and simulate MESI transitions across all cores
        return new MesiReport(Array.Empty<string>(), 0, 0, 0);
    }
}
