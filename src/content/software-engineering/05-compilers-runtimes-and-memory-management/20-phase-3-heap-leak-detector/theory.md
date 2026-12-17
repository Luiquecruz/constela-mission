# Phase 3 Project: Automated Heap Leak Detector

Single heap snapshots tell you *what* occupies memory right now, never *what is leaking over time*. A `500 MiB` static lookup cache that sits unchanged at `500 MiB` across four hours is healthy capacity, whereas a tiny `EventBus` listener map climbing steadily from `4 MiB` -> `12 MiB` -> `20 MiB` -> `28 MiB` across traffic captures will `OOMKill` every worker replica before dawn. Automated leak detectors combine **multi-snapshot diffs**, **reachability filtering**, and **dominator retained-size tracking** to separate growing leaks from static memory.

You need: Heap Profiling, Snapshots, and Dominator Trees and Generational Garbage Collectors: Gen 0, Gen 1, and Tenured.

## Filtering Unreachable Allocation Noise First

Production workers constantly churn transient Gen 0 objects that haven't hit the next collection safepoint when a snapshot fires. Before computing any global heap total, per-tag shallow byte total, or growth slope, the detector MUST trace reachability outward from `snapshot.roots`:

- Unreachable islands represent ephemeral dead garbage slated for the next minor or major GC pass—counting unrooted allocations produces false-positive leak alerts during harmless burst traffic!
- Only **reachable** live objects contribute to `reachableBytes`, per-tag active byte totals, and dominator `retainedBytes`.

## Multi-Snapshot Growth Slopes vs. Static Cache Size

Across strictly increasing capture ticks $t_0 < t_1 < \dots < t_{n-1}$, real leaks demonstrate sustained positive growth rather than one-time warm-up allocation:

- **Global Trajectory:** Track `netHeapGrowthBytes` ($B_{n-1} - B_0$), global `heapSlopeBytesPerTick` ($\frac{\Delta B}{t_{n-1} - t_0}$), and `consecutiveGrowthTicks` (longest streak of strictly rising reachable heap transitions).
- **Per-Tag Suspect Classification:** A reachable `tag` is flagged in `suspectTags` only when ALL three sustained leak gates trip:
  1. `netGrowthBytes >= minNetGrowthBytes`
  2. `growthTicks >= minGrowthTicks` (transitions where tag shallow bytes increased strictly)
  3. `slopeBytesPerTick >= minRetainedSlopeBytesPerTick`

Notice why absolute size alone (`10,000`-byte LRU cache at steady state) triggers **zero** leak alerts: `netGrowthBytes = 0` and `growthTicks = 0`!

## Ranking True Retainers With Dominator Diffs

Knowing that tag `"listener"` grew by `20 MiB` still leaves developers asking *who* holds all those `"listener"` nodes alive. Running exact **dominator retained-size analysis** on the initial and final snapshots reveals every reachable node whose retained footprint grew (`finalRetainedBytes - initialRetainedBytes > 0`)—ranking true retaining roots like `globalEventBus` cleanly at the top of `topRetainers`.

## What breaks in production

Naive OOM alert scripts that page SRE teams based purely on raw heap utilization percentages (`RSS > 80%`) or flag the largest static cache inside a single heap dump flood on-call teams with false alarms every time traffic warms an LRU—while blind sampling that skips reachability tracing flags harmless Gen 0 request churn right before minor sweeps clear it cleanly.

## Common mistakes

- Flagging large steady-state caches purely by high initial or final absolute byte size instead of measuring sustained multi-snapshot `growthTicks` and positive `slopeBytesPerTick` across time.
- Failing to trace reachability outward from `roots` before accumulating tag totals or heap growth, letting ephemeral unreachable garbage inflate leak metrics and trigger false alarms.
- Summing raw descendants instead of computing exact dominator `retainedBytes` when ranking `topRetainers`, distorting shared-graph attribution across sibling branches.

## In practice

Run the **three-snapshot technique** after GC (`warmup -> baseline T0 -> traffic T1 -> traffic T2`), trigger full collections prior to capture or trace strict reachability in analyzers, enforce all three growth-rate thresholds (`minGrowthTicks`, `minNetGrowthBytes`, `minRetainedSlopeBytesPerTick`), and prioritize top growing retainers (`topRetainers`) to sever leaked root edges cleanly.

## Check yourself

1. Why must unreachable nodes in each snapshot be pruned before comparing per-tag byte growth across ticks?
2. Why does a healthy `2 GiB` static routing table fail every threshold of a slope-based automated leak detector?
3. How do `suspectTags` (shallow growth by type/tag) and `topRetainers` (dominator retained growth by parent ID) complement one another during incident triage?
