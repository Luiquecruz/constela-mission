Keep the register bank in a fresh `Dictionary<string, int>` seeded with `"R0"` through `"R3"` at `0`, and loop `while (pc < program.Count)`. Check `if (cycles >= maxCycles)` at the top of each iteration before fetching `program[pc]`.
---
Validate register names with a helper that checks `HashSet<string>` (`"R0"`, `"R1"`, `"R2"`, `"R3"`) and throws `ArgumentException`, and validate `JZ` `Target` with `instruction.Target < 0 || instruction.Target >= program.Count` before checking `registers[srcA] == 0`.
---
Only advance `pc += 1` when an instruction does not jump or halt. For `JZ`, set `pc = registers[srcA] == 0 ? instruction.Target : pc + 1`; for `HALT`, break out of the loop right after adding to `trace` and incrementing `cycles`.
