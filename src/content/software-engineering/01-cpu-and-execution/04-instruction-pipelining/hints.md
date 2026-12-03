Start with an empty-input guard: when `instructions.length === 0`, return `{ totalCycles: 0, stalls: 0, cpi: 0 }` immediately to avoid dividing by zero.
---
Track an array `issueCycles` as you walk `i` from `0` to `instructions.length - 1`. For `i === 0`, `issueCycles[0] = 1`. For `i > 0`, start with `let issue = issueCycles[i - 1] + 1` and raise `issue` whenever an earlier producer `j < i` matches a register in `instructions[i].sources`.
---
Compute the required minimum issue cycle for each matching earlier producer `j` (`dst !== null && instructions[i].sources.includes(dst)`): `s + 3` when `!forwarding`, `s + 2` when `forwarding && producer.kind === 'LOAD'`, and `s + 1` when `forwarding && producer.kind === 'ALU'`. Update `issue = Math.max(issue, required)`.
