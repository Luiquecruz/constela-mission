Start with an empty-input guard: when `not instructions`, return `{"total_cycles": 0, "stalls": 0, "cpi": 0.0}` immediately to avoid dividing by zero.
---
Track a list `issue_cycles` as you iterate `i` over `range(len(instructions))`. For `i == 0`, `issue = 1`; for `i > 0`, start with `issue = issue_cycles[i - 1] + 1` and raise `issue` whenever an earlier producer `j < i` matches a register in `instructions[i]["sources"]`.
---
Compute the required minimum issue cycle for each matching earlier producer `j` (`dst is not None and dst in instructions[i]["sources"]`): `s + 3` when `not forwarding`, `s + 2` when `forwarding and producer["kind"] == "LOAD"`, and `s + 1` when `forwarding and producer["kind"] == "ALU"`. Update `issue = max(issue, required)`.
