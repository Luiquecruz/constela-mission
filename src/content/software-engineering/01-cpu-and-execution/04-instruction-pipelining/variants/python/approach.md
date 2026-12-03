1. Return `{"total_cycles": 0, "stalls": 0, "cpi": 0.0}` immediately when `instructions` is empty.
2. Assign cycle `1` to instruction `0` and store each instruction's scheduled issue cycle in `issue_cycles`.
3. For each instruction `i > 0`, initialize its candidate issue cycle to `issue_cycles[i - 1] + 1`.
4. Scan earlier instructions `j < i` whose non-`None` `dst` appears in instruction `i`'s `sources`, compute the hazard constraint (`s + 3` without forwarding, `s + 2` for `"LOAD"` with forwarding, `s + 1` for `"ALU"` with forwarding), and take `max` with the candidate cycle.
5. From `last_issue = issue_cycles[-1]`, return `total_cycles = last_issue + 3`, `stalls = last_issue - len(instructions)`, and `cpi = total_cycles / len(instructions)`.
