using System;
using System.Collections.Generic;

public sealed record StackInstr(string Op, int Value = 0, int Slot = 0, int Target = 0);
public sealed record StackVmConfig(int LocalCount, int MaxSteps);
public sealed record StackVmResult(int Result, int Steps, int StackOps, int MaxStackDepth, int[] Locals);

public sealed record RegInstr(string Op, int Dst = 0, int Src1 = 0, int Src2 = 0, int Reg = 0, int Value = 0, int Target = 0);
public sealed record RegVmConfig(int RegisterCount, int MaxSteps);
public sealed record RegVmResult(int Result, int Steps, int RegisterWrites, int[] Registers);

public static class VirtualMachines
{
    public static StackVmResult ExecuteStackVm(IReadOnlyList<StackInstr> instructions, StackVmConfig config)
    {
        throw new NotImplementedException();
    }

    public static RegVmResult ExecuteRegisterVm(IReadOnlyList<RegInstr> instructions, RegVmConfig config)
    {
        throw new NotImplementedException();
    }
}
