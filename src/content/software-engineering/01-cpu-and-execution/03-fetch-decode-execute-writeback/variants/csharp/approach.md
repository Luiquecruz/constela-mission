1. Initialize `registers` (`R0` through `R3` to `0`), `pc = 0`, `cycles = 0`, and an empty `List<TraceEntry>` for `trace`.
2. Loop while `pc < program.Count`. At the start of each cycle, throw if `cycles >= maxCycles` so runaway jumps stop deterministically.
3. Fetch `program[pc]`, append `new TraceEntry(pc, instruction.Opcode)` to `trace`, and increment `cycles`.
4. Validate operands for the instruction's `Opcode` (valid register names for `LOAD`/`ADD`/`SUB`/`JZ`, integer bounds for `JZ` `Target`), throwing on any invalid opcode or operand.
5. Apply the ALU or register writeback, update `pc` (jumping to `Target` on `JZ` only when `SrcA` is `0`, otherwise `pc + 1`), and exit the loop immediately on `HALT`.
