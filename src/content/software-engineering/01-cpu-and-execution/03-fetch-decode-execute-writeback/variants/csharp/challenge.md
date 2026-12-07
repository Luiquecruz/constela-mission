Build a deterministic CPU simulator that runs a list of instructions through the fetch-decode-execute-writeback cycle.

```csharp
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
    public static ExecutionResult ExecuteProgram(IReadOnlyList<Instruction> program, int maxCycles);
}
```

Initial state: registers `R0`, `R1`, `R2`, and `R3` all start at `0`, and `pc` starts at `0`.

Each cycle fetches `program[pc]`, appends `new TraceEntry(pc, instruction.Opcode)` to `Trace`, increments `Cycles` by `1`, and executes the instruction:

| Opcode | Fields | Behavior |
| --- | --- | --- |
| `LOAD` | `Dst`, `Value` | Stores `Value` in `Dst` and advances `pc` to `pc + 1` |
| `ADD` | `Dst`, `SrcA`, `SrcB` | Stores `Registers[SrcA] + Registers[SrcB]` in `Dst` and advances `pc` to `pc + 1` |
| `SUB` | `Dst`, `SrcA`, `SrcB` | Stores `Registers[SrcA] - Registers[SrcB]` in `Dst` and advances `pc` to `pc + 1` |
| `JZ` | `SrcA`, `Target` | Sets `pc = Target` when `Registers[SrcA] == 0`; otherwise sets `pc = pc + 1` |
| `HALT` | — | Stops execution immediately (still counted in `Cycles` and `Trace`) |

Execution also stops cleanly if `pc` reaches `program.Count`.

Throw an exception (`InvalidOperationException` or `ArgumentException`) if:
- `cycles >= maxCycles` before the program halts or reaches `program.Count`,
- an instruction has an unknown `Opcode`,
- any referenced register (`Dst`, `SrcA`, or `SrcB`) is not one of `"R0"`, `"R1"`, `"R2"`, `"R3"`, or
- a `JZ` instruction has an out-of-bounds `Target` (`< 0` or `>= program.Count`).
