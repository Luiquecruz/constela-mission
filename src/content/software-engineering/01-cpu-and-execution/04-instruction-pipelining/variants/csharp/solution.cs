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
    private static int MinConsumerIssue(string producerKind, int producerIssue, bool forwarding)
    {
        if (!forwarding)
        {
            return producerIssue + 3;
        }
        return producerKind == "LOAD" ? producerIssue + 2 : producerIssue + 1;
    }

    public static ScheduleResult Schedule(IReadOnlyList<PipeInstruction> instructions, bool forwarding)
    {
        if (instructions.Count == 0)
        {
            return new ScheduleResult(0, 0, 0);
        }

        var issueCycles = new int[instructions.Count];
        for (var i = 0; i < instructions.Count; i++)
        {
            var issue = i == 0 ? 1 : issueCycles[i - 1] + 1;
            var sources = instructions[i].Sources;
            for (var j = 0; j < i; j++)
            {
                var producer = instructions[j];
                if (producer.Dst is not null && sources.Contains(producer.Dst))
                {
                    issue = Math.Max(issue, MinConsumerIssue(producer.Kind, issueCycles[j], forwarding));
                }
            }
            issueCycles[i] = issue;
        }

        var lastIssue = issueCycles[^1];
        var totalCycles = lastIssue + 3;
        var stalls = lastIssue - instructions.Count;
        return new ScheduleResult(totalCycles, stalls, (double)totalCycles / instructions.Count);
    }
}
