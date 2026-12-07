using Dojo;

public static class RegisterMachineTests
{
    [Test("updates zero and negative flags on arithmetic results")]
    public static void UpdatesZeroAndNegativeFlags()
    {
        var zeroResult = RegisterMachine.Run(
            [
                new RegInstruction("MOV", Dst: "R0", Value: 5),
                new RegInstruction("MOV", Dst: "R1", Value: 5),
                new RegInstruction("SUB", Dst: "R2", SrcA: "R0", SrcB: "R1"),
                new RegInstruction("HALT"),
            ],
            10);
        Assert.Equal(0, zeroResult.Registers["R2"]);
        Assert.Equal(new StatusFlags(true, false, false, false), zeroResult.Flags);
        Assert.Equal(4, zeroResult.Steps);

        var negResult = RegisterMachine.Run(
            [
                new RegInstruction("MOV", Dst: "R0", Value: 3),
                new RegInstruction("MOV", Dst: "R1", Value: 8),
                new RegInstruction("SUB", Dst: "R2", SrcA: "R0", SrcB: "R1"),
                new RegInstruction("MOV", Dst: "R3", Value: 250),
            ],
            10);
        Assert.Equal(-5, negResult.Registers["R2"]);
        Assert.Equal(-6, negResult.Registers["R3"]);
        Assert.Equal(new StatusFlags(false, true, true, false), negResult.Flags);
    }

    [Test("sets carry and overflow flags independently on eight-bit wraparound")]
    public static void SetsCarryAndOverflowIndependently()
    {
        var carryOnly = RegisterMachine.Run(
            [
                new RegInstruction("MOV", Dst: "R0", Value: -1),
                new RegInstruction("MOV", Dst: "R1", Value: 2),
                new RegInstruction("ADD", Dst: "R2", SrcA: "R0", SrcB: "R1"),
            ],
            10);
        Assert.Equal(1, carryOnly.Registers["R2"]);
        Assert.Equal(new StatusFlags(false, false, true, false), carryOnly.Flags);

        var overflowOnly = RegisterMachine.Run(
            [
                new RegInstruction("MOV", Dst: "R0", Value: 100),
                new RegInstruction("MOV", Dst: "R1", Value: 50),
                new RegInstruction("ADD", Dst: "R2", SrcA: "R0", SrcB: "R1"),
            ],
            10);
        Assert.Equal(-106, overflowOnly.Registers["R2"]);
        Assert.Equal(new StatusFlags(false, true, false, true), overflowOnly.Flags);

        var bothFlags = RegisterMachine.Run(
            [
                new RegInstruction("MOV", Dst: "R0", Value: -100),
                new RegInstruction("MOV", Dst: "R1", Value: -50),
                new RegInstruction("ADD", Dst: "R2", SrcA: "R0", SrcB: "R1"),
            ],
            10);
        Assert.Equal(106, bothFlags.Registers["R2"]);
        Assert.Equal(new StatusFlags(false, false, true, true), bothFlags.Flags);
    }

    [Test("compares operands without mutating destination registers")]
    public static void ComparesWithoutMutatingRegisters()
    {
        var equalBranch = RegisterMachine.Run(
            [
                new RegInstruction("MOV", Dst: "R0", Value: 7),
                new RegInstruction("MOV", Dst: "R1", Value: 7),
                new RegInstruction("CMP", SrcA: "R0", SrcB: "R1"),
                new RegInstruction("JEQ", Target: 5),
                new RegInstruction("MOV", Dst: "R2", Value: 99),
                new RegInstruction("HALT"),
            ],
            10);
        Assert.Equal(7, equalBranch.Registers["R0"]);
        Assert.Equal(7, equalBranch.Registers["R1"]);
        Assert.Equal(0, equalBranch.Registers["R2"]);
        Assert.Equal(0, equalBranch.Registers["R3"]);
        Assert.True(equalBranch.Flags.Zero);
        Assert.Equal(5, equalBranch.Steps);
    }

    // beginner mistake: checking Negative alone instead of Negative != Overflow for signed less-than
    [Test("branches accurately on signed less-than even when subtraction overflows")]
    public static void BranchesOnSignedLessThanWithOverflow()
    {
        var negLessThanPos = RegisterMachine.Run(
            [
                new RegInstruction("MOV", Dst: "R0", Value: -100),
                new RegInstruction("MOV", Dst: "R1", Value: 50),
                new RegInstruction("CMP", SrcA: "R0", SrcB: "R1"),
                new RegInstruction("JLT", Target: 6),
                new RegInstruction("MOV", Dst: "R2", Value: 99),
                new RegInstruction("HALT"),
                new RegInstruction("MOV", Dst: "R2", Value: 1),
                new RegInstruction("HALT"),
            ],
            20);
        Assert.Equal(1, negLessThanPos.Registers["R2"]);
        Assert.Equal(new StatusFlags(false, false, false, true), negLessThanPos.Flags);

        var posNotLessThanNeg = RegisterMachine.Run(
            [
                new RegInstruction("MOV", Dst: "R0", Value: 100),
                new RegInstruction("MOV", Dst: "R1", Value: -50),
                new RegInstruction("CMP", SrcA: "R0", SrcB: "R1"),
                new RegInstruction("JLT", Target: 6),
                new RegInstruction("MOV", Dst: "R2", Value: 99),
                new RegInstruction("HALT"),
                new RegInstruction("MOV", Dst: "R2", Value: 1),
                new RegInstruction("HALT"),
            ],
            20);
        Assert.Equal(99, posNotLessThanNeg.Registers["R2"]);
        Assert.Equal(new StatusFlags(false, true, true, true), posNotLessThanNeg.Flags);
    }

    [Test("stops with an error when the step budget is exceeded")]
    public static void StopsOnStepBudgetAndInvalidInputs()
    {
        Assert.Throws<Exception>(() =>
            RegisterMachine.Run(
                [
                    new RegInstruction("MOV", Dst: "R0", Value: 1),
                    new RegInstruction("CMP", SrcA: "R0", SrcB: "R0"),
                    new RegInstruction("JEQ", Target: 1),
                ],
                4));
        Assert.Throws<Exception>(() => RegisterMachine.Run([new RegInstruction("NOP")], 5));
        Assert.Throws<Exception>(() => RegisterMachine.Run([new RegInstruction("MOV", Dst: "R4", Value: 1)], 5));
        Assert.Throws<Exception>(() => RegisterMachine.Run([new RegInstruction("JEQ", Target: 99)], 5));
    }
}
