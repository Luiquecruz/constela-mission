// Top-level statements: Run executes these lines and prints the results; the tests ignore them.
var sample = PipelineScheduler.Schedule(
    [
        new PipeInstruction("LOAD", "R1", []),
        new PipeInstruction("ALU", "R2", ["R1", "R0"]),
    ],
    forwarding: true);
Console.WriteLine(sample);

public record PipeInstruction(string Kind, string? Dst, IReadOnlyList<string> Sources);
public record ScheduleResult(int TotalCycles, int Stalls, double Cpi);

public static class PipelineScheduler
{
    public static ScheduleResult Schedule(IReadOnlyList<PipeInstruction> instructions, bool forwarding)
    {
        if (instructions.Count == 0)
        {
            return new ScheduleResult(0, 0, 0);
        }

        // TODO: compute each instruction's issue cycle accounting for RAW dependencies and forwarding
        var lastIssue = instructions.Count;
        var totalCycles = lastIssue + 3;
        var stalls = lastIssue - instructions.Count;
        return new ScheduleResult(totalCycles, stalls, (double)totalCycles / instructions.Count);
    }
}
