1. Initialize `registers` (`R0`–`R3` to `0`), `flags = new StatusFlags(false, false, false, false)`, `pc = 0`, and `steps = 0`.
2. Define `ToSigned8(int value)` to wrap every `MOV`, `ADD`, and `SUB` result into `-128..127`, and extract a shared subtraction-flags helper for `SUB` and `CMP`.
3. Loop while `pc < program.Count`, throwing `InvalidOperationException` if `steps >= maxSteps` at the start of each step before fetching `program[pc]`.
4. Validate register names (`R0`–`R3`) and jump `Target` bounds unconditionally on `JEQ` and `JLT`.
5. Update `pc` using `flags.Zero` for `JEQ` and `flags.Negative != flags.Overflow` for `JLT`, and return immediately on `HALT`.
