// Top-level statements: Run executes these lines and prints the results; the tests ignore them.
var sample = CpuSimulator.ExecuteProgram(
    [
        new Instruction("LOAD", Dst: "R0", Value: 10),
        new Instruction("LOAD", Dst: "R1", Value: 4),
        new Instruction("SUB", Dst: "R2", SrcA: "R0", SrcB: "R1"),
        new Instruction("HALT"),
    ],
    20);
Console.WriteLine($"Cycles: {sample.Cycles}, R2: {sample.Registers["R2"]}");

public record Instruction(
    string Opcode,
    string? Dst = null,
    string? SrcA = null,
    string? SrcB = null,
    int Value = 0,
    int Target = 0);

public record TraceEntry(int Pc, string Opcode);

public record ExecutionResult(
    IReadOnlyDictionary<string, int> Registers,
    int Cycles,
    IReadOnlyList<TraceEntry> Trace);

public static class CpuSimulator
{
    private static readonly HashSet<string> ValidRegisters = ["R0", "R1", "R2", "R3"];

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

    public static ExecutionResult ExecuteProgram(IReadOnlyList<Instruction> program, int maxCycles)
    {
        var registers = new Dictionary<string, int>
        {
            ["R0"] = 0,
            ["R1"] = 0,
            ["R2"] = 0,
            ["R3"] = 0,
        };
        var pc = 0;
        var cycles = 0;
        var trace = new List<TraceEntry>();

        while (pc < program.Count)
        {
            if (cycles >= maxCycles)
            {
                throw new InvalidOperationException($"Cycle limit exceeded ({maxCycles})");
            }

            var instruction = program[pc];
            trace.Add(new TraceEntry(pc, instruction.Opcode));
            cycles += 1;

            switch (instruction.Opcode)
            {
                case "LOAD":
                {
                    var dst = RequireRegister(instruction.Dst, "Dst");
                    registers[dst] = instruction.Value;
                    pc += 1;
                    break;
                }
                case "ADD":
                {
                    var dst = RequireRegister(instruction.Dst, "Dst");
                    var srcA = RequireRegister(instruction.SrcA, "SrcA");
                    var srcB = RequireRegister(instruction.SrcB, "SrcB");
                    registers[dst] = registers[srcA] + registers[srcB];
                    pc += 1;
                    break;
                }
                case "SUB":
                {
                    var dst = RequireRegister(instruction.Dst, "Dst");
                    var srcA = RequireRegister(instruction.SrcA, "SrcA");
                    var srcB = RequireRegister(instruction.SrcB, "SrcB");
                    registers[dst] = registers[srcA] - registers[srcB];
                    pc += 1;
                    break;
                }
                case "JZ":
                {
                    var srcA = RequireRegister(instruction.SrcA, "SrcA");
                    var target = RequireTarget(instruction.Target, program.Count);
                    pc = registers[srcA] == 0 ? target : pc + 1;
                    break;
                }
                case "HALT":
                    return new ExecutionResult(registers, cycles, trace);
                default:
                    throw new ArgumentException($"Unknown opcode: {instruction.Opcode}");
            }
        }

        return new ExecutionResult(registers, cycles, trace);
    }
}
