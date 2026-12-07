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
    private static int ToSigned8(int value) => ((value & 0xff) ^ 0x80) - 0x80;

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

            if (inst.Opcode == "MOV")
            {
                // TODO: validate Dst register is one of R0..R3
                registers[inst.Dst!] = ToSigned8(inst.Value);
                pc += 1;
            }
            else if (inst.Opcode == "ADD")
            {
                // TODO: validate registers and set Carry and Overflow flags accurately
                var res = ToSigned8(registers[inst.SrcA!] + registers[inst.SrcB!]);
                flags = flags with { Zero = res == 0, Negative = res < 0 };
                registers[inst.Dst!] = res;
                pc += 1;
            }
            else if (inst.Opcode == "SUB")
            {
                // TODO: validate registers and set Carry (uA < uB) and Overflow flags accurately
                var res = ToSigned8(registers[inst.SrcA!] - registers[inst.SrcB!]);
                flags = flags with { Zero = res == 0, Negative = res < 0 };
                registers[inst.Dst!] = res;
                pc += 1;
            }
            else if (inst.Opcode == "CMP")
            {
                // TODO: compute SUB flags without modifying registers
                pc += 1;
            }
            else if (inst.Opcode == "JEQ")
            {
                // TODO: validate Target bounds unconditionally
                pc = flags.Zero ? inst.Target : pc + 1;
            }
            else if (inst.Opcode == "JLT")
            {
                // TODO: validate Target bounds and branch on flags.Negative != flags.Overflow
                pc = flags.Negative ? inst.Target : pc + 1;
            }
            else if (inst.Opcode == "HALT")
            {
                break;
            }
            else
            {
                // TODO: throw ArgumentException on unknown opcodes
                pc += 1;
            }
        }

        return new MachineResult(registers, flags, steps);
    }
}
