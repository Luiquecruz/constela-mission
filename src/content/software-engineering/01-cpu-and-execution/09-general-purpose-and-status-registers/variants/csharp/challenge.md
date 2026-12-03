Implement an 8-bit signed register machine simulator that maintains general-purpose registers (`R0`–`R3`) and ALU status flags (`Zero`, `Negative`, `Carry`, `Overflow`).

```csharp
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
    public static MachineResult Run(IReadOnlyList<RegInstruction> program, int maxSteps);
}
```

Initial state: `R0`, `R1`, `R2`, and `R3` all start at `0` (range `-128..127`), all four flags start `false`, `pc` starts at `0`, and `steps` starts at `0`.

Signed 8-bit wrap helper: `ToSigned8(n) = ((n & 0xff) ^ 0x80) - 0x80`.

Each step fetches `program[pc]`, increments `steps` by `1`, and executes:

| Opcode | Fields | Behavior |
| --- | --- | --- |
| `MOV` | `Dst`, `Value` | Sets `Registers[Dst] = ToSigned8(Value)`, leaves `Flags` unchanged, `pc += 1` |
| `ADD` | `Dst`, `SrcA`, `SrcB` | `uA = a & 0xff`, `uB = b & 0xff`, `sum = uA + uB`, `res = ToSigned8(sum)`. Updates `Zero = (res == 0)`, `Negative = (res < 0)`, `Carry = (sum > 255)`, `Overflow = ((a >= 0 && b >= 0 && res < 0) \|\| (a < 0 && b < 0 && res >= 0))`. Writes `res` to `Dst`, `pc += 1` |
| `SUB` | `Dst`, `SrcA`, `SrcB` | `uA = a & 0xff`, `uB = b & 0xff`, `res = ToSigned8(uA - uB)`. Updates `Zero = (res == 0)`, `Negative = (res < 0)`, `Carry = (uA < uB)` (x86 unsigned borrow), `Overflow = ((a >= 0 && b < 0 && res < 0) \|\| (a < 0 && b >= 0 && res >= 0))`. Writes `res` to `Dst`, `pc += 1` |
| `CMP` | `SrcA`, `SrcB` | Updates the exact same flags as `SUB` without modifying any register, `pc += 1` |
| `JEQ` | `Target` | Sets `pc = Target` iff `Flags.Zero` is `true`, else `pc += 1` |
| `JLT` | `Target` | Signed less-than: sets `pc = Target` iff `Flags.Negative != Flags.Overflow`, else `pc += 1` |
| `HALT` | — | Stops execution immediately (counted in `Steps`) |

Execution also stops cleanly if `pc == program.Count`.

Simulator validation rules — throw `ArgumentException` or `InvalidOperationException` if:
- `steps >= maxSteps` before halting or reaching `program.Count`,
- an instruction has an unknown `Opcode`,
- any referenced register (`Dst`, `SrcA`, or `SrcB`) is not one of `"R0"`, `"R1"`, `"R2"`, `"R3"`, or
- `JEQ` or `JLT` has an out-of-bounds `Target` (`< 0` or `>= program.Count`) — validated unconditionally whenever `JEQ` or `JLT` executes.
