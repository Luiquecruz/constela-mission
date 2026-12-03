Implement a deterministic 4-stage (`IF`, `ID`, `EX`, `WB`) pipeline scheduler that computes total execution cycles, inserted stall cycles, and average `CPI` with and without data forwarding.

```python
def schedule_pipeline(instructions: list[dict], forwarding: bool) -> dict: ...
# instruction: {"kind": "ALU" | "LOAD", "dst": str | None, "sources": list[str]}
# returns: {"total_cycles": int, "stalls": int, "cpi": float}
```

Scheduling rules:
- If `instructions` is empty, return `{"total_cycles": 0, "stalls": 0, "cpi": 0.0}`.
- The first instruction (index `0`) issues at cycle `1`.
- Each subsequent instruction `i` issues at the smallest integer cycle `c` that satisfies:
  1. `c >= prev_issue + 1` (in-order issue: at most one instruction issues per cycle), and
  2. For every earlier producer instruction `j < i` (issued at cycle `s`) whose non-`None` `dst` appears in instruction `i`'s `sources` (a read-after-write dependency):
     - If `forwarding` is `False`: `c >= s + 3` (`2` stalls at distance `1`, `1` stall at distance `2`).
     - If `forwarding` is `True` and producer `j` has `kind == "LOAD"`: `c >= s + 2` (`1` load-use stall at distance `1`).
     - If `forwarding` is `True` and producer `j` has `kind == "ALU"`: `c >= s + 1` (`0` stalls).
- Let `last_issue` be the issue cycle of the final instruction. Because the 4-stage pipeline needs `3` more cycles (`ID`, `EX`, `WB`) after the last instruction issues:
  - `total_cycles = last_issue + 3`
  - `stalls = last_issue - len(instructions)`
  - `cpi = total_cycles / len(instructions)`
