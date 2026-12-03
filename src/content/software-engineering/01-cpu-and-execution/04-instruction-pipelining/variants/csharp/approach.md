1. Return `new ScheduleResult(0, 0, 0)` immediately when `instructions.Count == 0`.
2. Assign cycle `1` to instruction `0` and record each instruction's scheduled issue cycle.
3. For each instruction `i > 0`, initialize its candidate issue cycle to `issueCycles[i - 1] + 1`.
4. Scan earlier instructions `j < i` whose non-null `Dst` appears in instruction `i`'s `Sources`, compute the hazard constraint (`s + 3` without forwarding, `s + 2` for `"LOAD"` with forwarding, `s + 1` for `"ALU"` with forwarding), and take `Math.Max` with the candidate cycle.
5. From `lastIssue = issueCycles[^1]`, return `totalCycles = lastIssue + 3`, `stalls = lastIssue - instructions.Count`, and `cpi = (double)totalCycles / instructions.Count`.
