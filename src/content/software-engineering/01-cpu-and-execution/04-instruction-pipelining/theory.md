# Instruction Pipelining and Data Hazards

Executing one instruction from start to finish before fetching the next leaves three-quarters of a CPU core idle on every clock tick. This lesson explains how instruction pipelining overlaps fetch, decode, execute, and writeback across consecutive instructions to drive throughput toward one instruction per cycle, and why read-after-write data dependencies force stalls when values are not ready in time.

You need: The Fetch-Decode-Execute-Writeback Cycle.

## Overlapping stages like an assembly line

In an unpipelined four-stage processor (`IF`, `ID`, `EX`, `WB`), running four instructions sequentially takes `4 × 4 = 16` cycles. **Instruction pipelining** splits the datapath with pipeline registers between stages so a new instruction can enter `IF` every cycle while earlier instructions advance downstream:

```text
Cycle:     1    2    3    4    5    6    7
Inst 1:   IF   ID   EX   WB
Inst 2:        IF   ID   EX   WB
Inst 3:             IF   ID   EX   WB
Inst 4:                  IF   ID   EX   WB
```

Pipelining does not reduce the **latency** of a single instruction—Instruction 1 still needs four cycles to complete writeback. Instead, it multiplies **throughput**: after the pipeline fills, one instruction finishes every cycle, bringing **Cycles Per Instruction (`CPI`)** close to `1.0`. If the last instruction issues into `IF` at cycle `lastIssue`, it finishes `WB` at cycle `lastIssue + 3`, so `N` independent instructions finish in `N + 3` cycles instead of `4N`.

## Read-after-write data hazards

Overlapping instructions works cleanly only when instructions are independent. A **read-after-write (RAW) data hazard** occurs when an instruction reads a register in `sources` that an earlier instruction writes in `dst` before that earlier instruction reaches `WB`:

```text
Cycle:              1    2    3    4    5    6    7
ADD R1, R0, R0:    IF   ID   EX   WB
ADD R2, R1, R0:        [st] [st]  IF   ID   EX   WB   (without forwarding)
```

Without **forwarding** (register-file bypass paths), a consumer cannot read `R1` during `ID` until the producer finishes `WB` at cycle `s + 3`. That forces the consumer's `ID` stage to cycle `s + 4` or later, meaning its issue cycle `c` must satisfy `c >= s + 3`. A consumer immediately following its producer (distance `1`) suffers `2` stall cycles (`s + 3` instead of `s + 1`); a consumer at distance `2` (with one unrelated instruction in between) suffers `1` stall cycle; at distance `3` or more, writeback has already completed and `0` stalls are needed.

## Forwarding and load-use stalls

Instead of waiting for `WB` to write the register file, modern cores add **forwarding paths (bypass multiplexers)** that route the `ALU` output directly from the end of `EX` back into the next instruction's `EX` inputs:

| Producer kind | Forwarding disabled | Forwarding enabled | Why |
| --- | --- | --- | --- |
| `ALU` | `c >= s + 3` (up to 2 stalls) | `c >= s + 1` (0 stalls) | ALU result is ready at end of `EX` for next `EX` |
| `LOAD` | `c >= s + 3` (up to 2 stalls) | `c >= s + 2` (1 stall) | Memory data arrives too late for the next cycle's `EX` |

Even with forwarding enabled, a **`LOAD` followed immediately by a dependent instruction** incurs a mandatory **load-use stall** (`c >= s + 2`, or 1 bubble). Memory data is not available at the start of the very next cycle's `EX` stage, so the hardware inserts one stall cycle before forwarding the loaded value. Compilers hide this stall by scheduling an independent instruction between the `LOAD` and its consumer whenever one is available.

## What breaks in production

Tight inner loops in hot paths—such as byte parsers, checksum calculators, decompression routines, and serialization encoders—often contain long serial dependency chains where every iteration updates the same accumulator or chases a linked-list pointer. Even on a fast multi-gigahertz core with full forwarding, back-to-back dependent loads and dependent arithmetic instructions serialize the pipeline, inflating `CPI` well above `1.0` and cutting single-core throughput in half under peak traffic while CPU utilization still reads 100%.

## Common mistakes

- **Assuming forwarding eliminates all data stalls.** Forwarding removes stalls after `ALU` producers, but a direct `LOAD` consumer still suffers a single-cycle load-use stall because memory data arrives later than an ALU result.
- **Treating an instruction as dependent on itself.** An instruction like `ADD R1, R1, R0` reads `R1` from earlier producers only; it never stalls on its own `dst` write.
- **Forgetting the pipeline drain cycles in total time.** When the last instruction issues at cycle `lastIssue`, it still needs three more stages (`ID`, `EX`, `WB`), making `totalCycles = lastIssue + 3`.

## In practice

Compilers and CPU schedulers constantly reorder independent instructions to fill load-use slots, unroll loops with multiple independent accumulators, and expose instruction-level parallelism. When profiling with hardware performance counters (`perf stat`), comparing retired `instructions` against `cycles` gives the empirical `CPI`: a high `CPI` alongside low cache-miss rates points to core pipeline bottlenecks—such as serial data dependencies, branch mispredictions, or front-end stalls—requiring top-down or stall-breakdown profiling to pinpoint the exact cause. In the challenge, you will implement a deterministic four-stage pipeline scheduler that calculates issue cycles, stall bubbles, and `CPI`.

## Check yourself

1. Why does pipelining increase instruction throughput without lowering the latency of an individual instruction?
2. At distance 1 (`ALU` followed immediately by a dependent `ALU`), how many stall cycles are inserted without forwarding versus with forwarding?
3. How can a compiler eliminate a load-use stall without changing the hardware?
