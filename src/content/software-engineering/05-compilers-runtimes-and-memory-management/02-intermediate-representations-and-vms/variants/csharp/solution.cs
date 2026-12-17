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
    private static int CheckRange(int value, int min, int max, string name)
    {
        if (value < min || value > max)
        {
            throw new ArgumentOutOfRangeException(name, $"{name} must be between {min} and {max}");
        }
        return value;
    }

    public static StackVmResult ExecuteStackVm(IReadOnlyList<StackInstr> instructions, StackVmConfig config)
    {
        if (instructions is null || instructions.Count == 0)
        {
            throw new ArgumentException("instructions must not be empty", nameof(instructions));
        }
        if (config is null)
        {
            throw new ArgumentNullException(nameof(config));
        }

        int localCount = CheckRange(config.LocalCount, 1, 32, nameof(config.LocalCount));
        int maxSteps = CheckRange(config.MaxSteps, 1, 100_000, nameof(config.MaxSteps));

        var locals = new int[localCount];
        var stack = new List<int>();
        int pc = 0;
        int steps = 0;
        int stackOps = 0;
        int maxStackDepth = 0;

        void PushVal(int val)
        {
            stack.Add(val);
            stackOps++;
            if (stack.Count > maxStackDepth)
            {
                maxStackDepth = stack.Count;
            }
        }

        int PopVal()
        {
            if (stack.Count == 0)
            {
                throw new InvalidOperationException("Stack underflow");
            }
            int idx = stack.Count - 1;
            int val = stack[idx];
            stack.RemoveAt(idx);
            stackOps++;
            return val;
        }

        while (pc < instructions.Count)
        {
            steps++;
            if (steps > maxSteps)
            {
                throw new InvalidOperationException("Stack VM exceeded maxSteps limit");
            }

            var instr = instructions[pc] ?? throw new ArgumentException("Instruction cannot be null");
            switch (instr.Op)
            {
                case "PUSH":
                    PushVal(instr.Value);
                    pc++;
                    break;
                case "LOAD":
                    PushVal(locals[CheckRange(instr.Slot, 0, localCount - 1, "Slot")]);
                    pc++;
                    break;
                case "STORE":
                    locals[CheckRange(instr.Slot, 0, localCount - 1, "Slot")] = PopVal();
                    pc++;
                    break;
                case "ADD":
                {
                    int right = PopVal();
                    int left = PopVal();
                    PushVal(checked(left + right));
                    pc++;
                    break;
                }
                case "SUB":
                {
                    int right = PopVal();
                    int left = PopVal();
                    PushVal(checked(left - right));
                    pc++;
                    break;
                }
                case "MUL":
                {
                    int right = PopVal();
                    int left = PopVal();
                    PushVal(checked(left * right));
                    pc++;
                    break;
                }
                case "JZ":
                {
                    int target = CheckRange(instr.Target, 0, instructions.Count - 1, "Target");
                    int cond = PopVal();
                    pc = cond == 0 ? target : pc + 1;
                    break;
                }
                case "JMP":
                    pc = CheckRange(instr.Target, 0, instructions.Count - 1, "Target");
                    break;
                case "HALT":
                    return new StackVmResult(
                        stack.Count > 0 ? stack[stack.Count - 1] : 0,
                        steps,
                        stackOps,
                        maxStackDepth,
                        locals
                    );
                default:
                    throw new ArgumentException($"Unknown opcode: {instr.Op}");
            }
        }

        throw new InvalidOperationException("Stack VM terminated without HALT instruction");
    }

    public static RegVmResult ExecuteRegisterVm(IReadOnlyList<RegInstr> instructions, RegVmConfig config)
    {
        if (instructions is null || instructions.Count == 0)
        {
            throw new ArgumentException("instructions must not be empty", nameof(instructions));
        }
        if (config is null)
        {
            throw new ArgumentNullException(nameof(config));
        }

        int registerCount = CheckRange(config.RegisterCount, 1, 32, nameof(config.RegisterCount));
        int maxSteps = CheckRange(config.MaxSteps, 1, 100_000, nameof(config.MaxSteps));

        var registers = new int[registerCount];
        int pc = 0;
        int steps = 0;
        int registerWrites = 0;

        int CheckReg(int idx) => CheckRange(idx, 0, registerCount - 1, "Reg");

        while (pc < instructions.Count)
        {
            steps++;
            if (steps > maxSteps)
            {
                throw new InvalidOperationException("Register VM exceeded maxSteps limit");
            }

            var instr = instructions[pc] ?? throw new ArgumentException("Instruction cannot be null");
            switch (instr.Op)
            {
                case "MOVI":
                    registers[CheckReg(instr.Dst)] = instr.Value;
                    registerWrites++;
                    pc++;
                    break;
                case "ADD":
                    registers[CheckReg(instr.Dst)] = checked(registers[CheckReg(instr.Src1)] + registers[CheckReg(instr.Src2)]);
                    registerWrites++;
                    pc++;
                    break;
                case "SUB":
                    registers[CheckReg(instr.Dst)] = checked(registers[CheckReg(instr.Src1)] - registers[CheckReg(instr.Src2)]);
                    registerWrites++;
                    pc++;
                    break;
                case "MUL":
                    registers[CheckReg(instr.Dst)] = checked(registers[CheckReg(instr.Src1)] * registers[CheckReg(instr.Src2)]);
                    registerWrites++;
                    pc++;
                    break;
                case "JZ":
                {
                    int reg = CheckReg(instr.Reg);
                    int target = CheckRange(instr.Target, 0, instructions.Count - 1, "Target");
                    pc = registers[reg] == 0 ? target : pc + 1;
                    break;
                }
                case "JMP":
                    pc = CheckRange(instr.Target, 0, instructions.Count - 1, "Target");
                    break;
                case "HALT":
                {
                    int outReg = CheckReg(instr.Reg);
                    return new RegVmResult(registers[outReg], steps, registerWrites, registers);
                }
                default:
                    throw new ArgumentException($"Unknown opcode: {instr.Op}");
            }
        }

        throw new InvalidOperationException("Register VM terminated without HALT instruction");
    }
}
