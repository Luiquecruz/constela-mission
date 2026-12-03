using Dojo;

public static class CpuSimulatorTests
{
    [Test("loads immediate values and computes arithmetic in registers")]
    public static void LoadsAndComputesArithmetic()
    {
        var result = CpuSimulator.ExecuteProgram(
            [
                new Instruction("LOAD", Dst: "R0", Value: 12),
                new Instruction("LOAD", Dst: "R1", Value: 5),
                new Instruction("ADD", Dst: "R2", SrcA: "R0", SrcB: "R1"),
                new Instruction("SUB", Dst: "R3", SrcA: "R0", SrcB: "R1"),
                new Instruction("HALT"),
            ],
            10);

        Assert.Equal(12, result.Registers["R0"]);
        Assert.Equal(5, result.Registers["R1"]);
        Assert.Equal(17, result.Registers["R2"]);
        Assert.Equal(7, result.Registers["R3"]);
        Assert.Equal(5, result.Cycles);
    }

    [Test("runs a countdown loop until the zero jump terminates it")]
    public static void RunsCountdownLoop()
    {
        var result = CpuSimulator.ExecuteProgram(
            [
                new Instruction("LOAD", Dst: "R0", Value: 3),
                new Instruction("LOAD", Dst: "R1", Value: 1),
                new Instruction("LOAD", Dst: "R2", Value: 0),
                new Instruction("JZ", SrcA: "R0", Target: 7),
                new Instruction("ADD", Dst: "R2", SrcA: "R2", SrcB: "R1"),
                new Instruction("SUB", Dst: "R0", SrcA: "R0", SrcB: "R1"),
                new Instruction("JZ", SrcA: "R3", Target: 3),
                new Instruction("HALT"),
            ],
            50);

        Assert.Equal(0, result.Registers["R0"]);
        Assert.Equal(1, result.Registers["R1"]);
        Assert.Equal(3, result.Registers["R2"]);
        Assert.Equal(0, result.Registers["R3"]);
        Assert.Equal(17, result.Cycles);
    }

    // beginner mistake: jumping unconditionally instead of checking whether the source register equals zero
    [Test("branches to the target address only when the source register is zero")]
    public static void BranchesOnlyWhenZero()
    {
        var notZero = CpuSimulator.ExecuteProgram(
            [
                new Instruction("LOAD", Dst: "R0", Value: 5),
                new Instruction("JZ", SrcA: "R0", Target: 4),
                new Instruction("LOAD", Dst: "R1", Value: 42),
                new Instruction("HALT"),
                new Instruction("LOAD", Dst: "R1", Value: 99),
                new Instruction("HALT"),
            ],
            10);
        Assert.Equal(42, notZero.Registers["R1"]);
        Assert.Equal(4, notZero.Cycles);

        var isZero = CpuSimulator.ExecuteProgram(
            [
                new Instruction("LOAD", Dst: "R0", Value: 0),
                new Instruction("JZ", SrcA: "R0", Target: 4),
                new Instruction("LOAD", Dst: "R1", Value: 42),
                new Instruction("HALT"),
                new Instruction("LOAD", Dst: "R1", Value: 99),
                new Instruction("HALT"),
            ],
            10);
        Assert.Equal(99, isZero.Registers["R1"]);
        Assert.Equal(4, isZero.Cycles);
    }

    [Test("records the program counter trace for every executed cycle")]
    public static void RecordsTrace()
    {
        var result = CpuSimulator.ExecuteProgram(
            [
                new Instruction("LOAD", Dst: "R0", Value: 0),
                new Instruction("JZ", SrcA: "R0", Target: 3),
                new Instruction("LOAD", Dst: "R1", Value: 1),
                new Instruction("HALT"),
            ],
            10);

        Assert.SequenceEqual(
            [new TraceEntry(0, "LOAD"), new TraceEntry(1, "JZ"), new TraceEntry(3, "HALT")],
            result.Trace);
        Assert.Equal(3, result.Cycles);

        var fallsOffEnd = CpuSimulator.ExecuteProgram([new Instruction("LOAD", Dst: "R0", Value: 7)], 5);
        Assert.Equal(7, fallsOffEnd.Registers["R0"]);
        Assert.SequenceEqual([new TraceEntry(0, "LOAD")], fallsOffEnd.Trace);
    }

    [Test("stops with an error when execution exceeds the cycle limit")]
    public static void StopsOnCycleLimitAndInvalidInputs()
    {
        Assert.Throws<Exception>(() =>
            CpuSimulator.ExecuteProgram(
                [new Instruction("LOAD", Dst: "R0", Value: 0), new Instruction("JZ", SrcA: "R0", Target: 0)],
                4));
        Assert.Throws<Exception>(() =>
            CpuSimulator.ExecuteProgram([new Instruction("MUL", Dst: "R0", SrcA: "R1", SrcB: "R2")], 5));
        Assert.Throws<Exception>(() =>
            CpuSimulator.ExecuteProgram([new Instruction("LOAD", Dst: "R9", Value: 1)], 5));
        Assert.Throws<Exception>(() =>
            CpuSimulator.ExecuteProgram([new Instruction("JZ", SrcA: "R0", Target: 9)], 5));
    }
}
