Keep the register bank in a fresh `{ R0: 0, R1: 0, R2: 0, R3: 0 }` object and loop while `pc < program.length`. Check `cycles >= maxCycles` at the top of each iteration before fetching `program[pc]`.
---
Validate register names with a helper that checks `new Set(['R0', 'R1', 'R2', 'R3'])` and validate `JZ` `target` with `Number.isInteger(target) && target >= 0 && target < program.length` before checking whether `registers[srcA] === 0`.
---
Only advance `pc += 1` when an instruction does not jump or halt. For `JZ`, set `pc = registers[srcA] === 0 ? target : pc + 1`; for `HALT`, break out of the loop right after pushing to `trace` and incrementing `cycles`.
