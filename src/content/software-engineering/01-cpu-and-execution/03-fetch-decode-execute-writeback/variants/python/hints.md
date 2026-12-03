Keep the register bank in a fresh `{"R0": 0, "R1": 0, "R2": 0, "R3": 0}` dictionary and loop while `pc < len(program)`. Check `cycles >= max_cycles` at the top of each iteration before fetching `program[pc]`.
---
Validate register names against `{"R0", "R1", "R2", "R3"}` and validate `JZ` `target` with `isinstance(target, int) and not isinstance(target, bool) and 0 <= target < len(program)` before checking `registers[src_a] == 0`.
---
Only advance `pc += 1` when an instruction does not jump or halt. For `JZ`, set `pc = target if registers[src_a] == 0 else pc + 1`; for `HALT`, break out of the loop right after appending to `trace` and incrementing `cycles`.
