# Concurrent and Incremental Garbage Collection

When multi-gigabyte heaps make full Stop-the-World (STW) tracing unacceptable for latency SLOs, modern runtimes eliminate big freezes by slicing GC work into small increments or running mark threads **concurrently** alongside executing application code. Keeping graph consistency while application threads mutate pointers mid-trace requires **tri-color write and read barriers**.

You need: Stop-the-World Pauses and P99 Tail Latency and Memory Barriers and Weak Hardware Consistency.

## Incremental vs. Concurrent Tracing

Both strategies shrink pause windows without reducing total GC CPU work:

- **Incremental Marking:** Pauses mutators briefly for `1–2 ms` slices, scans a batch of Grey nodes, returns control to user code, and repeats until the mark queue empties—keeping single-threaded runtimes like browser JS interactive under `16 ms` frame budgets.
- **Concurrent Marking & Compaction:** Dedicated background GC threads scan the object graph on separate CPU cores *simultaneously* while application threads continue handling requests! Brief STW checkpoints (`< 1 ms`) occur solely at safepoints to capture root stacks and finalize trace completion.

## Write Barriers: Protecting Tri-Color Invariants Mid-Flight

Running application mutators while marking creates a classic lost-object concurrency race:
1. Collector finishes scanning **Black** object `B` (`B.slot` was `null`).
2. Application code writes `B.slot = W` (pointing `B` to an unvisited **White** child `W`), *then* deletes the only **Grey** path `G.slot = null` leading to `W`.
3. Because `B` is already Black, the collector will never re-scan `B`, and `G` no longer points to `W`—falsely leaving live `W` White and sweeping live memory!

Compilers emit lightweight **write barriers** (or **read barriers** in moving collectors like ZGC/Shenandoah) on every reference assignment during concurrent marking to maintain the strong/weak tri-color invariant:
- **Dijkstra Insertion Barrier:** Shades newly assigned target `W` Grey immediately upon `B.slot = W`.
- **Snapshot-at-the-Beginning (SATB / Yuasa) Deletion Barrier:** Before overwriting `G.slot = null`, pushes the overwritten old target `W` into a grey mark buffer so no object alive at snapshot start can slip away. Any extra garbage created *after* snapshot start (**floating garbage**) stays safe until the following GC cycle.

## What breaks in production

Low-pause concurrent collectors trade raw pause duration for **mutator allocation pacing** and barrier CPU overhead: if worker threads allocate gigabytes per second faster than background GC mark threads can drain the mark queue, the collector hits **concurrent mode failure (allocation stall)**—slamming mutators back into a sudden synchronous Stop-the-World emergency sweep or forcing goroutines/tasks to pay direct **mark assist** taxes!

## Common mistakes

- Expecting concurrent GC to have zero CPU overhead, forgetting write/read barriers and background GC worker threads still consume CPU core headroom (`10%–25%` capacity budget).
- Setting memory limits so close to live heap size that concurrent collectors hit allocation stalls because floating garbage cannot wait one extra cycle.
- Failing to benchmark allocation rate under peak burst load alongside concurrent GC pacing headroom.

## In practice

Leave `20%–35%` memory headroom above steady-state live heap size when running low-latency concurrent GCs (Go `GOGC`/`GOMEMLIMIT`, .NET Server GC background mode, Java G1/ZGC), monitor **allocation rate vs. mark assist / stall telemetry**, and remember reducing temporary allocations still shrinks GC CPU tax proportionally across every collector architecture.

## Check yourself

1. Describe the exact sequence of mutator writes during concurrent marking that causes a live **White** object `W` to be lost without a write barrier.
2. What is **floating garbage** under a Snapshot-at-the-Beginning (SATB) collector, and why is it safe?
3. What causes an **allocation stall** (concurrent mode failure) even when running a concurrent collector?
