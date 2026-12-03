Start with an empty-input guard: when `instructions.Count == 0`, return `new ScheduleResult(0, 0, 0)` immediately to avoid dividing by zero.
---
Track an `int[]` or `List<int>` `issueCycles` as you walk `i` from `0` to `instructions.Count - 1`. For `i == 0`, `issueCycles[0] = 1`. For `i > 0`, start with `int issue = issueCycles[i - 1] + 1` and raise `issue` whenever an earlier producer `j < i` matches a register in `instructions[i].Sources`.
---
Compute the required minimum issue cycle for each matching earlier producer `j` (`producer.Dst is not null && instructions[i].Sources.Contains(producer.Dst)`): `s + 3` when `!forwarding`, `s + 2` when `forwarding && producer.Kind == "LOAD"`, and `s + 1` when `forwarding && producer.Kind == "ALU"`. Update `issue = Math.Max(issue, required)`.
