1. Initialize `registers` (`R0` through `R3` to `0`), `pc = 0`, `cycles = 0`, and an empty `trace` list.
2. Loop while `pc < program.length`. At the start of each cycle, throw if `cycles >= maxCycles` so runaway jumps stop deterministically.
3. Fetch the instruction at `pc`, record `{ pc, opcode }` in `trace`, and increment `cycles`.
4. Validate operands for the instruction's opcode (valid register names for `LOAD`/`ADD`/`SUB`/`JZ`, integer bounds for `JZ` `target`), throwing on any invalid opcode or operand.
5. Apply the ALU or register writeback, update `pc` (jumping to `target` on `JZ` only when `srcA` is `0`, otherwise `pc + 1`), and exit the loop immediately on `HALT`.
