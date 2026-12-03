1. Initialize `registers` (`R0`–`R3` to `0`), `flags` (`zero`, `negative`, `carry`, `overflow` all `False`), `pc = 0`, and `steps = 0`.
2. Define `_to_signed8(value)` to wrap every `MOV`, `ADD`, and `SUB` result into `-128..127`, and extract a shared subtraction-flags helper for `SUB` and `CMP`.
3. Loop while `pc < len(program)`, raising `ValueError` if `steps >= max_steps` at the start of each step before fetching `program[pc]`.
4. Validate register names (`R0`–`R3`), integer immediates for `MOV`, and jump `target` bounds unconditionally on `JEQ` and `JLT`.
5. Update `pc` using `flags["zero"]` for `JEQ` and `flags["negative"] != flags["overflow"]` for `JLT`, and stop immediately on `HALT`.
