using Dojo;

public static class PipelineSchedulerTests
{
    [Test("runs independent instructions with zero stalls")]
    public static void RunsIndependentInstructions()
    {
        PipeInstruction[] independent =
        [
            new("ALU", "R0", []),
            new("ALU", "R1", []),
            new("ALU", "R2", []),
            new("ALU", "R3", []),
        ];
        Assert.Equal(new ScheduleResult(7, 0, 1.75), PipelineScheduler.Schedule(independent, false));
        Assert.Equal(new ScheduleResult(7, 0, 1.75), PipelineScheduler.Schedule(independent, true));
    }

    // beginner mistake: ignoring RAW dependencies and assuming instructions always issue one per cycle
    [Test("inserts data hazard stalls when forwarding is disabled")]
    public static void InsertsStallsWithoutForwarding()
    {
        PipeInstruction[] distanceOne =
        [
            new("ALU", "R1", []),
            new("ALU", "R2", ["R1"]),
        ];
        Assert.Equal(new ScheduleResult(7, 2, 3.5), PipelineScheduler.Schedule(distanceOne, false));

        PipeInstruction[] distanceTwo =
        [
            new("ALU", "R1", []),
            new("ALU", "R3", []),
            new("ALU", "R2", ["R1"]),
        ];
        var d2 = PipelineScheduler.Schedule(distanceTwo, false);
        Assert.Equal(7, d2.TotalCycles);
        Assert.Equal(1, d2.Stalls);
        Assert.Equal(7.0 / 3.0, d2.Cpi, 1e-6);

        PipeInstruction[] chain =
        [
            new("ALU", "R1", []),
            new("ALU", "R2", ["R1"]),
            new("ALU", "R3", ["R2"]),
        ];
        var chained = PipelineScheduler.Schedule(chain, false);
        Assert.Equal(10, chained.TotalCycles);
        Assert.Equal(4, chained.Stalls);
    }

    [Test("eliminates arithmetic hazard stalls when forwarding is enabled")]
    public static void EliminatesAluStallsWithForwarding()
    {
        PipeInstruction[] chain =
        [
            new("ALU", "R1", []),
            new("ALU", "R2", ["R1"]),
            new("ALU", "R3", ["R2", "R1"]),
            new("ALU", "R3", ["R3", "R0"]),
        ];
        var result = PipelineScheduler.Schedule(chain, true);
        Assert.Equal(7, result.TotalCycles);
        Assert.Equal(0, result.Stalls);
        Assert.Equal(1.75, result.Cpi, 1e-6);
    }

    [Test("keeps a single load-use stall even with forwarding enabled")]
    public static void KeepsSingleLoadUseStall()
    {
        PipeInstruction[] immediateUse =
        [
            new("LOAD", "R1", []),
            new("ALU", "R2", ["R1"]),
        ];
        Assert.Equal(new ScheduleResult(6, 1, 3.0), PipelineScheduler.Schedule(immediateUse, true));

        PipeInstruction[] reordered =
        [
            new("LOAD", "R1", []),
            new("ALU", "R3", []),
            new("ALU", "R2", ["R1"]),
        ];
        Assert.Equal(new ScheduleResult(6, 0, 2.0), PipelineScheduler.Schedule(reordered, true));
    }

    [Test("handles empty instruction streams cleanly")]
    public static void HandlesEmptyStream()
    {
        Assert.Equal(new ScheduleResult(0, 0, 0.0), PipelineScheduler.Schedule([], false));
        Assert.Equal(new ScheduleResult(0, 0, 0.0), PipelineScheduler.Schedule([], true));
    }
}
