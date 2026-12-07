Build a deterministic CPU simulator that runs a list of instructions through the fetch-decode-execute-writeback cycle.

```ts
export type RegisterName = 'R0' | 'R1' | 'R2' | 'R3';

export interface Instruction {
  opcode: string;
  dst?: string;
  srcA?: string;
  srcB?: string;
  value?: number;
  target?: number;
}

export interface TraceEntry {
  pc: number;
  opcode: string;
}

export interface ExecutionResult {
  registers: Record<RegisterName, number>;
  cycles: number;
  trace: TraceEntry[];
}

export function executeProgram(program: Instruction[], maxCycles: number): ExecutionResult
```

Initial state: registers `R0`, `R1`, `R2`, and `R3` all start at `0`, and `pc` starts at `0`.

Each cycle fetches `program[pc]`, appends `{ pc, opcode }` to `trace`, increments `cycles` by `1`, and executes the instruction:

| Opcode | Fields | Behavior |
| --- | --- | --- |
| `LOAD` | `dst`, `value` | Stores `value` in `dst` and advances `pc` to `pc + 1` |
| `ADD` | `dst`, `srcA`, `srcB` | Stores `registers[srcA] + registers[srcB]` in `dst` and advances `pc` to `pc + 1` |
| `SUB` | `dst`, `srcA`, `srcB` | Stores `registers[srcA] - registers[srcB]` in `dst` and advances `pc` to `pc + 1` |
| `JZ` | `srcA`, `target` | Sets `pc = target` when `registers[srcA] === 0`; otherwise sets `pc = pc + 1` |
| `HALT` | — | Stops execution immediately (still counted in `cycles` and `trace`) |

Execution also stops cleanly if `pc` reaches `program.length`.

Throw an `Error` if:
- `cycles >= maxCycles` before the program halts or reaches `program.length`,
- an instruction has an unknown `opcode`,
- any referenced register (`dst`, `srcA`, or `srcB`) is not one of `'R0'`, `'R1'`, `'R2'`, `'R3'`, or
- a `JZ` instruction has an out-of-bounds `target` (`< 0` or `>= program.length`, or not an integer).
