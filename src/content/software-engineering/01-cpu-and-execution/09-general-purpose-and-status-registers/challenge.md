Implement an 8-bit signed register machine simulator that maintains general-purpose registers (`R0`–`R3`) and ALU status flags (`zero`, `negative`, `carry`, `overflow`).

```ts
export interface RegInstruction {
  opcode: string;
  dst?: string;
  srcA?: string;
  srcB?: string;
  value?: number;
  target?: number;
}

export interface StatusFlags {
  zero: boolean;
  negative: boolean;
  carry: boolean;
  overflow: boolean;
}

export interface MachineResult {
  registers: Record<'R0' | 'R1' | 'R2' | 'R3', number>;
  flags: StatusFlags;
  steps: number;
}

export function runRegisterMachine(program: RegInstruction[], maxSteps: number): MachineResult
```

Initial state: `R0`, `R1`, `R2`, and `R3` all start at `0` (range `-128..127`), all four flags start `false`, `pc` starts at `0`, and `steps` starts at `0`.

Signed 8-bit wrap helper: `toSigned8(n) = ((n & 0xff) ^ 0x80) - 0x80`.

Each step fetches `program[pc]`, increments `steps` by `1`, and executes:

| Opcode | Fields | Behavior |
| --- | --- | --- |
| `MOV` | `dst`, `value` | Sets `registers[dst] = toSigned8(value)`, leaves `flags` unchanged, `pc += 1` |
| `ADD` | `dst`, `srcA`, `srcB` | `uA = a & 0xff`, `uB = b & 0xff`, `sum = uA + uB`, `res = toSigned8(sum)`. Updates `zero = (res === 0)`, `negative = (res < 0)`, `carry = (sum > 255)`, `overflow = ((a >= 0 && b >= 0 && res < 0) \|\| (a < 0 && b < 0 && res >= 0))`. Writes `res` to `dst`, `pc += 1` |
| `SUB` | `dst`, `srcA`, `srcB` | `uA = a & 0xff`, `uB = b & 0xff`, `res = toSigned8(uA - uB)`. Updates `zero = (res === 0)`, `negative = (res < 0)`, `carry = (uA < uB)` (x86 unsigned borrow), `overflow = ((a >= 0 && b < 0 && res < 0) \|\| (a < 0 && b >= 0 && res >= 0))`. Writes `res` to `dst`, `pc += 1` |
| `CMP` | `srcA`, `srcB` | Updates the exact same flags as `SUB` without modifying any register, `pc += 1` |
| `JEQ` | `target` | Sets `pc = target` iff `flags.zero` is `true`, else `pc += 1` |
| `JLT` | `target` | Signed less-than: sets `pc = target` iff `flags.negative !== flags.overflow`, else `pc += 1` |
| `HALT` | — | Stops execution immediately (counted in `steps`) |

Execution also stops cleanly if `pc === program.length`.

Simulator validation rules — throw an `Error` if:
- `steps >= maxSteps` before halting or reaching `program.length`,
- an instruction has an unknown `opcode`,
- any referenced register (`dst`, `srcA`, or `srcB`) is not one of `'R0'`, `'R1'`, `'R2'`, `'R3'`, or
- `JEQ` or `JLT` has an out-of-bounds `target` (`< 0` or `>= program.length`, or not an integer) — validated unconditionally whenever `JEQ` or `JLT` executes.
