Implement a deterministic 4-stage (`IF`, `ID`, `EX`, `WB`) pipeline scheduler that computes total execution cycles, inserted stall cycles, and average `CPI` with and without data forwarding.

```ts
export interface PipeInstruction {
  kind: string; // 'ALU' | 'LOAD'
  dst: string | null;
  sources: string[];
}

export interface ScheduleResult {
  totalCycles: number;
  stalls: number;
  cpi: number;
}

export function schedulePipeline(instructions: PipeInstruction[], forwarding: boolean): ScheduleResult
```

Scheduling rules:
- If `instructions` is empty, return `{ totalCycles: 0, stalls: 0, cpi: 0 }`.
- The first instruction (index `0`) issues at cycle `1`.
- Each subsequent instruction `i` issues at the smallest integer cycle `c` that satisfies:
  1. `c >= prevIssue + 1` (in-order issue: at most one instruction issues per cycle), and
  2. For every earlier producer instruction `j < i` (issued at cycle `s`) whose non-null `dst` appears in instruction `i`'s `sources` (a read-after-write dependency):
     - If `forwarding === false`: `c >= s + 3` (`2` stalls at distance `1`, `1` stall at distance `2`).
     - If `forwarding === true` and producer `j` has `kind === 'LOAD'`: `c >= s + 2` (`1` load-use stall at distance `1`).
     - If `forwarding === true` and producer `j` has `kind === 'ALU'`: `c >= s + 1` (`0` stalls).
- Let `lastIssue` be the issue cycle of the final instruction. Because the 4-stage pipeline needs `3` more cycles (`ID`, `EX`, `WB`) after the last instruction issues:
  - `totalCycles = lastIssue + 3`
  - `stalls = lastIssue - instructions.length`
  - `cpi = totalCycles / instructions.length`
