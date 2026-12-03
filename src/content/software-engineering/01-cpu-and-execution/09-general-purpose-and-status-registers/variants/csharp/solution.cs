// Top-level statements: Run executes these lines and prints the results; the tests ignore them.
var sample = RegisterMachine.Run(
    [
        new RegInstruction("MOV", Dst: "R0", Value: 100),
        new RegInstruction("MOV", Dst: "R1", Value: 50),
        new RegInstruction("ADD", Dst: "R2", SrcA: "R0", SrcB: "R1"),
        new RegInstruction("HALT"),
    ],
    10);
Console.WriteLine($"R2: {sample.Registers["R2"]}, Flags: {sample.Flags}");

public record RegInstruction(
    string Opcode,
    string? Dst = null,
    string? SrcA = null,
    string? SrcB = null,
    int Value = 0,
    int Target = 0);

public record StatusFlags(bool Zero, bool Negative, bool Carry, bool Overflow);

public record MachineResult(
    IReadOnlyDictionary<string, int> Registers,
    StatusFlags Flags,
    int Steps);

public static class RegisterMachine
{
    private static readonly HashSet<string> ValidRegisters = ["R0", "R1", "R2", "R3"];

    private static int ToSigned8(int value) => ((value & 0xff) ^ 0x80) - 0x80;

    private static string RequireRegister(string? name, string role)
    {
        if (name is null || !ValidRegisters.Contains(name))
        {
            throw new ArgumentException($"Invalid {role} register: {name}");
        }
        return name;
    }

    private static int RequireTarget(int target, int programCount)
    {
        if (target < 0 || target >= programCount)
        {
            throw new ArgumentException($"Out-of-bounds jump target: {target}");
        }
        return target;
    }

    private static (int Result, StatusFlags Flags) ComputeSubResult(int a, int b)
    {
        var uA = a & 0xff;
        var uB = b & 0xff;
        var res = ToSigned8(uA - uB);
        var flags = new StatusFlags(
            Zero: res == 0,
            Negative: res < 0,
            Carry: uA < uB,
            Overflow: (a >= 0 && b < 0 && res < 0) || (a < 0 && b >= 0 && res >= 0));
        return (res, flags);
    }

    public static MachineResult Run(IReadOnlyList<RegInstruction> program, int maxSteps)
    {
        var registers = new Dictionary<string, int>
        {
            ["R0"] = 0,
            ["R1"] = 0,
            ["R2"] = 0,
            ["R3"] = 0,
        };
        var flags = new StatusFlags(false, false, false, false);
        var pc = 0;
        var steps = 0;

        while (pc < program.Count)
        {
            if (steps >= maxSteps)
            {
                throw new InvalidOperationException($"Step budget exceeded ({maxSteps})");
            }
            var inst = program[pc];
            steps += 1;

            switch (inst.Opcode)
            {
                case "MOV":
                {
                    var dst = RequireRegister(inst.Dst, "Dst");
                    registers[dst] = ToSigned8(inst.Value);
                    pc += 1;
                    break;
                }
                case "ADD":
                {
                    var dst = RequireRegister(inst.Dst, "Dst");
                    var a = registers[RequireRegister(inst.SrcA, "SrcA")];
                    var b = registers[RequireRegister(inst.SrcB, "SrcB")];
                    var sum = (a & 0xff) + (b & 0xff);
                    var res = ToSigned8(sum);
                    flags = new StatusFlags(
                        Zero: res == 0,
                        Negative: res < 0,
                        Carry: sum > 255,
                        Overflow: (a >= 0 && b >= 0 && res < 0) || (a < 0 && b < 0 && res >= 0));
                    registers[dst] = res;
                    pc += 1;
                    break;
                }
                case "SUB":
                {
                    var dst = RequireRegister(inst.Dst, "Dst");
                    var a = registers[RequireRegister(inst.SrcA, "SrcA")];
                    var b = registers[RequireRegister(inst.SrcB, "SrcB")];
                    var (res, nextFlags) = ComputeSubResult(a, b);
                    flags = nextFlags;
                    registers[dst] = res;
                    pc += 1;
                    break;
                }
                case "CMP":
                {
                    var a = registers[RequireRegister(inst.SrcA, "SrcA")];
                    var b = registers[RequireRegister(inst.SrcB, "SrcB")];
                    (_, flags) = ComputeSubResult(a, b);
                    pc += 1;
                    break;
                }
                case "JEQ":
                {
                    var target = RequireTarget(inst.Target, program.Count);
                    pc = flags.Zero ? target : pc + 1;
                    break;
                }
                case "JLT":
                {
                    var target = RequireTarget(inst.Target, program.Count);
                    pc = flags.Negative != flags.Overflow ? target : pc + 1;
                    break;
                }
                case "HALT":
                    return new MachineResult(registers, flags, steps);
                default:
                    throw new ArgumentException($"Unknown opcode: {inst.Opcode}");
            }
        }

        return new MachineResult(registers, flags, steps);
    }
}
