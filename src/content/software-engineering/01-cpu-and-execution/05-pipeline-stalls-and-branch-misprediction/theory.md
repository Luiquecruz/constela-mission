# Pipeline Bubbles and Branch Misprediction

Instruction pipelining keeps every stage of a CPU core busy by overlapping consecutive instructions, yet a single conditional jump can throw that assembly line into disarray. Because the fetch unit needs the next instruction address on the very next clock cycle—before the execute stage evaluates the branch condition—cores rely on **branch prediction** to guess which path to fetch, paying a multi-cycle **pipeline bubble** whenever that guess is wrong.

You need: Instruction Pipelining and Data Hazards.

## Control hazards and pipeline bubbles

A **control hazard** arises whenever the program counter can take one of two paths depending on an instruction that has not finished executing yet. In a four-stage pipeline (`IF`, `ID`, `EX`, `WB`), a conditional branch enters `IF` on cycle 1, decodes in `ID` on cycle 2, and does not resolve its comparison in `EX` until cycle 3. Waiting for `EX` to finish before fetching the next instruction would stall the front end for two cycles on every branch—inserting empty **pipeline bubbles** (`NOP` slots) and wrecking IPC because roughly one in every five instructions in typical server code is a branch.

Instead of stalling, modern processors predict the branch direction during `IF` and keep fetching speculatively down the predicted path. If the prediction matches the actual outcome when `EX` resolves, zero cycles are lost. If the prediction was wrong, the core must squash (discard) every younger instruction already fetched behind the branch and redirect `IF` to the true target address, losing `penaltyCycles` of useful work per misprediction.

## Static vs. dynamic branch predictors

The simplest predictors are **static**: they make the same guess regardless of execution history:

- **Always-taken**: assumes every conditional branch jumps to its target (useful for backward loop branches that repeat many times).
- **Always-not-taken**: assumes execution always falls through to `pc + 1` (minimizes hardware complexity on simple embedded pipelines).

Static guesses fail whenever code alternates or exhibits data-dependent patterns. **Dynamic branch predictors** track recent branch outcomes in small on-die history tables. A naive **1-bit predictor** simply remembers the last outcome: if a branch was taken, predict taken next time; if it was not taken, flip immediately to not-taken. That single-bit memory stumbles on loops: when a loop runs `100` iterations and exits once, the exit flips the prediction to not-taken, guaranteeing a second avoidable misprediction when the loop runs again.

## Two-bit saturating counters

A **two-bit saturating counter** fixes that loop-exit jitter by adding hysteresis across four states (`0` through `3`):

- `0`: strongly not-taken (predicts not-taken)
- `1`: weakly not-taken (predicts not-taken)
- `2`: weakly taken (predicts taken)
- `3`: strongly taken (predicts taken)

When a branch resolves as taken, the counter increments up to a ceiling of `3` (`min(3, state + 1)`); when not taken, it decrements down to a floor of `0` (`max(0, state - 1)`). Starting from `1` (weakly not-taken), the first taken branch moves the counter to `2` (weakly taken, entering the taken regime on the next prediction), and a second taken branch saturates it at `3` (strongly taken). Once saturated at `3`, a single loop exit drops the counter to `2` (weakly taken)—so the predictor absorbs the lone exit and still predicts taken on the next entry. It takes two consecutive non-taken outcomes to flip the prediction direction.

## Measuring flush penalties and accuracy

Prediction accuracy alone hides the true cost of control hazards because deeper pipelines amplify every mistake. On a pipeline with flush penalty $P$, $M$ mispredictions across $B$ branches waste $M \times P$ cycles in pipeline flushes:

```text
Total Penalty Cycles = Mispredictions x Penalty Cycles per Flush
Accuracy             = (Total Branches - Mispredictions) / Total Branches
```

Even a `95%` accuracy rate means one in twenty branches flushes the pipeline; on deep superscalar cores where a flush discards fifteen or more cycles of wider instruction windows, unpredictable branches quickly dominate total execution time.

## What breaks in production

Unpredictable, data-dependent branches inside tight request-processing loops—such as parsing untrusted JSON payloads, matching unsorted feature flags, or dispatching across heterogeneous object types in hot analytics pipelines—trigger relentless pipeline flushes. Hardware performance counters show elevated bad-speculation rates and collapsed IPC even when L1/L3 cache hit rates look healthy. Under burst traffic, a workload switch from sorted or homogeneous batches to mixed random inputs can cut per-core throughput dramatically without changing algorithmic Big-O complexity, exhausting worker pools and spiking tail latency.

## Common mistakes

- **Flipping dynamic predictions on a single opposite outcome.** Using 1-bit hysteresis instead of a two-bit saturating counter causes two mispredictions around every loop exit—once on exit and once on re-entry.
- **Ignoring the flush multiplier behind accuracy percentages.** Assuming a `90%` prediction hit rate is negligible overlooks that every remaining `10%` miss flushes multiple in-flight pipeline stages across the core width.
- **Tuning predictable branches while ignoring data-dependent ones.** Guarding null checks that almost never fail costs nearly zero cycles, whereas branching on random 50/50 keys inside a loop destroys pipeline throughput.

## In practice

Profile CPU-bound hot paths with hardware counters (`branch-misses` alongside `instructions` and `cycles`) before rewriting logic. Where a tight loop branches unpredictably on input values, consider sorting or partitioning batches beforehand if correctness allows, or replace control-flow branches with branchless conditional select operations, bitmasks, or lookup tables so instructions stay in the pipeline without speculation flushes.

## Check yourself

1. Why does a 1-bit branch predictor mispredict twice on a repeating loop that exits once and immediately runs again?
2. How does a two-bit saturating counter starting at state `1` behave over the sequence `[taken, taken, taken, not-taken, taken]`?
3. Why does a deeper pipeline increase the throughput loss of a `5%` branch misprediction rate?
