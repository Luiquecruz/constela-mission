1. Initialize `registers` (`R0` through `R3` to `0`), `pc = 0`, `cycles = 0`, and an empty `trace` list.
2. Loop while `pc < len(program)`. At the start of each cycle, raise `ValueError` if `cycles >= max_cycles` so runaway jumps stop deterministically.
3. Fetch the instruction at `pc`, append `{"pc": pc, "opcode": opcode}` to `trace`, and increment `cycles`.
4. Validate operands for the instruction's opcode (valid register names for `LOAD`/`ADD`/`SUB`/`JZ`, integer bounds for `JZ` `target`), raising `ValueError` on any invalid opcode or operand.
5. Apply the ALU or register writeback, update `pc` (jumping to `target` on `JZ` only when `src_a` is `0`, otherwise `pc + 1`), and exit the loop immediately on `HALT`.
