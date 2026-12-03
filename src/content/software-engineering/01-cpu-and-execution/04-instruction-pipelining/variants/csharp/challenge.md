Implement a deterministic 4-stage (`IF`, `ID`, `EX`, `WB`) pipeline scheduler that computes total execution cycles, inserted stall cycles, and average `CPI` with and without data forwarding.

```csharp
public record PipeInstruction(string Kind, string? Dst, IReadOnlyList<string> Sources);
public record ScheduleResult(int TotalCycles, int Stalls, double Cpi);

public static class PipelineScheduler
{
    public static ScheduleResult Schedule(IReadOnlyList<PipeInstruction> instructions, bool forwarding);
}
```

Scheduling rules:
- If `instructions.Count == 0`, return `new ScheduleResult(0, 0, 0)`.
- The first instruction (index `0`) issues at cycle `1`.
- Each subsequent instruction `i` issues at the smallest integer cycle `c` that satisfies:
  1. `c >= prevIssue + 1` (in-order issue: at most one instruction issues per cycle), and
  2. For every earlier producer instruction `j < i` (issued at cycle `s`) whose non-null `Dst` appears in instruction `i`'s `Sources` (a read-after-write dependency):
     - If `forwarding == false`: `c >= s + 3` (`2` stalls at distance `1`, `1` stall at distance `2`).
     - If `forwarding == true` and producer `j` has `Kind == "LOAD"`: `c >= s + 2` (`1` load-use stall at distance `1`).
     - If `forwarding == true` and producer `j` has `Kind == "ALU"`: `c >= s + 1` (`0` stalls).
- Let `lastIssue` be the issue cycle of the final instruction. Because the 4-stage pipeline needs `3` more cycles (`ID`, `EX`, `WB`) after the last instruction issues:
  - `TotalCycles = lastIssue + 3`
  - `Stalls = lastIssue - instructions.Count`
  - `Cpi = (double)TotalCycles / instructions.Count`
