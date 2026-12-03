# Hardware and Software Prefetching

Waiting until an instruction misses in L1d before starting a 100 ns DRAM fetch stalls out-of-order pipelines once the reorder buffer fills. **Prefetching** hides that latency by predicting which cache lines a loop will need next and issuing asynchronous loads ahead of time—before execution actually reaches those instructions.

You need: Spatial Locality and Contiguous Memory and The Three Cs: Compulsory, Capacity, and Conflict Misses.

## Hardware Stream and Stride Prefetchers

Modern CPU cores embed multiple hardware prefetchers watching L1d and L2 miss patterns. The most common is the **sequential/next-line prefetcher**, which automatically fetches line `N + 1` whenever line `N` is accessed, plus **stride prefetchers** that detect constant address deltas (`addr`, `addr + k`, `addr + 2k`) and pull upcoming lines into L2 or L1 ahead of the loop cursor.

Hardware prefetchers face two hard physical boundaries:

1. **4 KiB virtual page limits:** Because hardware prefetchers operate on virtual or stream addresses and cannot predict whether the next virtual 4 KiB page maps to contiguous physical DRAM (or is even mapped without a page fault), most hardware prefetchers stop at page boundaries until the program explicitly crosses into the new page.
2. **Irregular pointer chasing:** Indirect lookups (`nodes[idx].next`, hash bucket probes, tree pointers) have unpredictable addresses with no constant stride, defeating hardware prefetchers completely.

## Software Prefetching and Over-Prefetching Risks

When access addresses are irregular yet known a few iterations early—such as walking a queue of hash keys or tree indices—programs can issue **software prefetch hints** (such as x86-64 `PREFETCHT0` or Arm64 `PRFM PLDL1KEEP`). Software prefetches are non-blocking hints: they trigger a background cache-line load without faulting on invalid addresses and without stalling the pipeline.

However, prefetching is never free. Prefetching too far ahead wastes memory bandwidth, evicts hot lines before they are consumed (**cache pollution**), or drops unused lines if the loop exits early. Prefetching data that is already hit by hardware sequential prefetchers simply adds extra instruction overhead in L1i.

## What breaks in production

A batch graph scorer or pointer-heavy index lookup emits software prefetch hints indiscriminately across every hash lookup, or runs multiple parallel streaming consumers on a memory-bandwidth-saturated host. Instead of speeding up queries, speculative prefetches flood the memory controller queues and displace active L2/L3 entries, increasing cache miss latency for concurrent API requests while burning extra DRAM bandwidth.

## Common mistakes

- Adding software prefetch instructions to sequential array loops where hardware stream prefetchers already run faster with zero instruction overhead.
- Prefetching only 1 iteration ahead (too late to hide a 100 ns DRAM round-trip) or 500 iterations ahead (polluting L1/L2 before lines are read).
- Expecting hardware prefetchers to traverse linked lists, random hash probes, or huge strides that cross 4 KiB page boundaries on every step.

## In practice

Rely on contiguous layouts so hardware stream prefetchers engage automatically with zero manual hints. Reserve software prefetching strictly for measured DRAM-bound irregular lookups (such as batched hash-table probes) where you can compute addresses 4 to 16 iterations ahead and verify real speedup under production-representative load.

## Check yourself

1. Why do hardware stride prefetchers typically stop at 4 KiB OS page boundaries?
2. Why can a hardware prefetcher accelerate a strided array scan yet fail completely on linked-list traversal?
3. What negative side effects occur when software prefetching runs too aggressively or too far ahead?
