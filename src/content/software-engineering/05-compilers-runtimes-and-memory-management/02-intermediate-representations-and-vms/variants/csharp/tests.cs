using System;
using Dojo;

public static class VirtualMachinesTests
{
    [Test("evaluates arithmetic expressions and locals on the stack machine")]
    public static void EvaluatesArithmeticAndLocals()
    {
        var result = VirtualMachines.ExecuteStackVm(
            new[]
            {
                new StackInstr("PUSH", Value: 6),
                new StackInstr("STORE", Slot: 0),
                new StackInstr("LOAD", Slot: 0),
                new StackInstr("PUSH", Value: 4),
                new StackInstr("PUSH", Value: 2),
                new StackInstr("ADD"),
                new StackInstr("MUL"),
                new StackInstr("HALT"),
            },
            new StackVmConfig(2, 100)
        );

        Assert.Equal(36, result.Result);
        Assert.Equal(8, result.Steps);
        Assert.Equal(11, result.StackOps);
        Assert.Equal(3, result.MaxStackDepth);
        Assert.SequenceEqual(new[] { 6, 0 }, result.Locals);
    }

    // beginner mistake: popping stack operands in reversed order for subtraction
    [Test("preserves operand order for subtraction on the stack machine")]
    public static void PreservesSubtractionOrder()
    {
        var result = VirtualMachines.ExecuteStackVm(
            new[]
            {
                new StackInstr("PUSH", Value: 20),
                new StackInstr("PUSH", Value: 5),
                new StackInstr("SUB"),
                new StackInstr("HALT"),
            },
            new StackVmConfig(1, 50)
        );

        Assert.Equal(15, result.Result);
        Assert.Equal(4, result.Steps);
    }

    [Test("runs counted loops on the register machine with fewer dispatch steps")]
    public static void RunsCountedLoopsOnRegisterVm()
    {
        var stackLoop = VirtualMachines.ExecuteStackVm(
            new[]
            {
                new StackInstr("PUSH", Value: 0),
                new StackInstr("STORE", Slot: 0),
                new StackInstr("PUSH", Value: 4),
                new StackInstr("STORE", Slot: 1),
                new StackInstr("PUSH", Value: 1),
                new StackInstr("STORE", Slot: 2),
                new StackInstr("LOAD", Slot: 1),
                new StackInstr("JZ", Target: 17),
                new StackInstr("LOAD", Slot: 0),
                new StackInstr("LOAD", Slot: 1),
                new StackInstr("ADD"),
                new StackInstr("STORE", Slot: 0),
                new StackInstr("LOAD", Slot: 1),
                new StackInstr("LOAD", Slot: 2),
                new StackInstr("SUB"),
                new StackInstr("STORE", Slot: 1),
                new StackInstr("JMP", Target: 6),
                new StackInstr("LOAD", Slot: 0),
                new StackInstr("HALT"),
            },
            new StackVmConfig(3, 200)
        );

        var regLoop = VirtualMachines.ExecuteRegisterVm(
            new[]
            {
                new RegInstr("MOVI", Dst: 0, Value: 0),
                new RegInstr("MOVI", Dst: 1, Value: 4),
                new RegInstr("MOVI", Dst: 2, Value: 1),
                new RegInstr("JZ", Reg: 1, Target: 7),
                new RegInstr("ADD", Dst: 0, Src1: 0, Src2: 1),
                new RegInstr("SUB", Dst: 1, Src1: 1, Src2: 2),
                new RegInstr("JMP", Target: 3),
                new RegInstr("HALT", Reg: 0),
            },
            new RegVmConfig(4, 200)
        );

        Assert.Equal(10, stackLoop.Result);
        Assert.Equal(10, regLoop.Result);
        Assert.Equal(21, regLoop.Steps);
        Assert.Equal(true, regLoop.Steps < stackLoop.Steps);
        Assert.Equal(11, regLoop.RegisterWrites);
    }

    [Test("rejects stack underflow, bad register indexes, and step limit overruns")]
    public static void RejectsInvalidProgramsAndOverruns()
    {
        Assert.Throws<InvalidOperationException>(() =>
            VirtualMachines.ExecuteStackVm(
                new[] { new StackInstr("ADD"), new StackInstr("HALT") },
                new StackVmConfig(1, 10)
            )
        );
        Assert.Throws<InvalidOperationException>(() =>
            VirtualMachines.ExecuteStackVm(
                new[] { new StackInstr("JMP", Target: 0) },
                new StackVmConfig(1, 5)
            )
        );
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            VirtualMachines.ExecuteRegisterVm(
                new[] { new RegInstr("MOVI", Dst: 4, Value: 1), new RegInstr("HALT") },
                new RegVmConfig(2, 10)
            )
        );
        Assert.Throws<InvalidOperationException>(() =>
            VirtualMachines.ExecuteRegisterVm(
                new[] { new RegInstr("MOVI", Dst: 0, Value: 1) },
                new RegVmConfig(2, 10)
            )
        );
    }
}
