1. Return `{ totalCycles: 0, stalls: 0, cpi: 0 }` immediately when the instruction list is empty.
2. Assign cycle `1` to instruction `0` and record each instruction's scheduled issue cycle in an array.
3. For each instruction `i > 0`, initialize its candidate issue cycle to `prevIssue + 1`.
4. Scan earlier instructions `j < i` whose non-null `dst` appears in instruction `i`'s `sources`, compute the hazard constraint (`s + 3` without forwarding, `s + 2` for `LOAD` with forwarding, `s + 1` for `ALU` with forwarding), and take the maximum with the candidate cycle.
5. From `lastIssue = issueCycles[instructions.length - 1]`, return `totalCycles = lastIssue + 3`, `stalls = lastIssue - instructions.length`, and `cpi = totalCycles / instructions.length`.
