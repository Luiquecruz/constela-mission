# Memory Physics: SRAM vs. DRAM

Every server balances two conflicting demands: registers and caches need nanosecond response times, while databases and application heaps need tens or hundreds of gigabytes of capacity. No single transistor circuit satisfies both constraints, so hardware splits memory into two physically distinct technologies: **SRAM** near the execution core and **DRAM** across main memory modules.

You need: CPU Boot, Registers and the Clock.

## 6T SRAM: fast, static, and expensive

**Static Random-Access Memory (SRAM)** stores each bit inside a cross-coupled inverter latch—typically built from **six transistors per bit (6T)**. Two transistors form each inverter in a feedback loop, and two access transistors connect the cell to bitlines during reads or writes.

Because the feedback loop actively reinforces its voltage level as long as power flows, SRAM holds data indefinitely without periodic recharging. Reads are **non-destructive**: sensing the bitlines does not drain the stored value. That stability lets SRAM switch in roughly `1` to `4` nanoseconds, keeping pace with CPU clock cycles. The penalty is silicon density and static leakage power: six transistors per bit consume massive die area, limiting SRAM to on-die **L1, L2, and L3 caches** measured in kilobytes or tens of megabytes.

## 1T1C DRAM: dense, leaky, and dynamic

**Dynamic Random-Access Memory (DRAM)** shrinks each bit down to **one transistor and one microscopic capacitor (1T1C)**. A charged capacitor represents `1`; a discharged capacitor represents `0`. Shrinking from six transistors down to one transistor and one capacitor yields roughly an order-of-magnitude jump in density and dramatically lower cost per gigabyte, allowing servers to pack hundreds of gigabytes of main memory.

That simplicity comes with two physical penalties:

- **Destructive reads**: opening the access transistor shares the tiny cell capacitor charge with a precharged bitline (held near mid-voltage) so a sense amplifier can detect the small voltage swing. That charge sharing disturbs the stored cell voltage—discharging a `1` or pulling up a `0`—so the sense amplifier must immediately drive the bitline full-swing to **restore** the bit before closing the row.
- **Refresh cycles**: microscopic capacitors leak charge continuously through silicon substrates. To prevent bits from fading into noise, the memory controller must periodically pause normal traffic to read and rewrite every row within its retention window (commonly `64` milliseconds, tightening to `32` milliseconds under high temperatures)—a background tax known as **DRAM refresh**.

## Row buffers, activate, and precharge latency

DRAM chips organize cells into two-dimensional grids (**banks**, **rows**, and **columns**), not flat byte arrays. At the bottom of each bank sits a row of sense amplifiers called the **row buffer** (often holding several kilobytes per row):

1. **Row-buffer hit**: when a memory read targets a column inside the row already sitting open in the row buffer, the controller serves it directly at column-access speed (`CAS`).
2. **Row-buffer miss (conflict)**: when the next access targets a different row in the same bank, the controller must first **precharge** (close the current row and stabilize bitlines), then **activate** (`RAS`, copying the new row into the sense amplifiers), and finally read the target column.

Precharge plus activate roughly doubles or triples access latency compared to an open-row hit, meaning "random access" memory is far faster when accessed sequentially or within hot pages than when jumping across scattered addresses.

## What breaks in production

Pointer-heavy data structures, scattered hash buckets, and random graph traversals turn DRAM requests into continuous **row-buffer conflicts**, forcing repeated precharge-and-activate cycles that stall memory controllers and spike P99 latency under load. At high rack temperatures, DRAM capacitor leakage accelerates, forcing controllers to double refresh frequency—stealing active bus cycles from running workloads—while marginal cells accumulate bit flips. Left unmonitored, uncorrectable ECC memory errors crash kernel processes or silently corrupt in-memory index structures, and repeated accesses to adjacent rows can trigger electrical disturbance (**Rowhammer**) across neighboring charge cells.

## Common mistakes

- **Treating DRAM as uniform random-access memory.** Jumping randomly across gigabytes causes row-buffer misses and bank conflicts that pay full precharge and activate latency on every miss, unlike sequential scans that hit an open row.
- **Assuming cache capacity can simply replace DRAM.** Building gigabytes of 6T SRAM on a CPU die is physically and thermally prohibitive because of transistor area and leakage power.
- **Ignoring memory channel symmetry and thermal refresh overhead.** Populating uneven memory DIMMs across CPU sockets breaks multi-channel interleaving bandwidth, while elevated rack temperatures or reliability policies trigger doubled refresh rates that consume active memory bus cycles.

## In practice

Favor contiguous layouts (flat arrays, struct-of-arrays tables, and arena buffers) so memory traffic streams sequentially through open DRAM row buffers instead of bouncing randomly across rows. On production servers, populate every memory channel symmetrically per socket, keep inlet airflow within thermal specs to avoid doubled refresh overhead, and alert on rising hardware ECC corrected-error rates (`EDAC` telemetry) before uncorrectable errors trigger outages.

## Check yourself

1. Why does a DRAM read require an immediate restore writeback while an SRAM read does not?
2. What physical difference explains why SRAM caches hold megabytes while DRAM holds hundreds of gigabytes?
3. What sequence of hardware steps makes a DRAM row-buffer miss much slower than a row-buffer hit?
