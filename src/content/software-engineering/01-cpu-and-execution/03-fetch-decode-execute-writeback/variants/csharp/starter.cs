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

            if (instruction.Opcode == "LOAD")
            {
                // TODO: validate that Dst is one of R0..R3 before writing
                registers[instruction.Dst!] = instruction.Value;
                pc += 1;
            }
            else if (instruction.Opcode == "ADD")
            {
                // TODO: validate that Dst, SrcA, and SrcB are valid registers (R0..R3)
                registers[instruction.Dst!] = registers[instruction.SrcA!] + registers[instruction.SrcB!];
                pc += 1;
            }
            else if (instruction.Opcode == "SUB")
            {
                // TODO: validate that Dst, SrcA, and SrcB are valid registers (R0..R3)
                registers[instruction.Dst!] = registers[instruction.SrcA!] - registers[instruction.SrcB!];
                pc += 1;
            }
            else if (instruction.Opcode == "JZ")
            {
                // TODO: validate register & Target bounds, and jump only when registers[SrcA] == 0 (otherwise pc += 1)
                pc = instruction.Target;
            }
            else if (instruction.Opcode == "HALT")
            {
                break;
            }
            else
            {
                // TODO: throw ArgumentException for unknown opcodes
                pc += 1;
            }
        }

        return new ExecutionResult(registers, cycles, trace);
    }
}
