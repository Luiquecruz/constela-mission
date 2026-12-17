# L1 Instruction and Data Caches

Every clock cycle, a superscalar CPU core can fetch multiple instructions and issue loads or stores at the same time, which would stall immediately if code and data shared one port to slow DRAM. Level 1 (L1) caches solve this bottleneck by placing tiny, high-speed SRAM arrays directly beside the execution units, split into dedicated instruction and data sides.

You need: Memory Physics: SRAM vs. DRAM and The Memory Wall: Why CPUs Outpaced RAM.

## Split Harvard Architecture at Level 1

Although main memory uses a unified address space where instructions and data live together (a von Neumann memory model), modern CPU cores adopt a split Harvard layout at L1: **L1i** holds decoded or raw instruction bytes, and **L1d** holds load and store data. Splitting them provides separate read/write ports and independent tag lookups, eliminating structural hazards when the fetch unit pulls the next instruction stream in the exact same cycle that load/store pipelines read or write heap fields.

On mainstream server and workstation cores, L1i and L1d are typically 32 KiB to 64 KiB each per physical core, with hit latencies around four to five cycles (roughly 1 ns). Keeping them tiny allows physical placement adjacent to the fetch and load-store queues so wire delay stays minimal.

## Virtual Indexing and Physical Tagging

Load and store instructions produce virtual addresses, yet cache coherence and DMA require physical addresses. Translating virtual addresses through the TLB before indexing L1 would add critical cycles to every load. Most L1 caches therefore use **Virtually Indexed, Physically Tagged (VIPT)** lookups: the lower page-offset bits index the cache sets in parallel with TLB virtual-to-physical translation, and the resulting physical page frame number is compared against the L1 tags in the next stage.

When a program executes tight loops whose instructions fit inside L1i (for instance, a compact hot serializer), the fetch front end runs near peak bandwidth. Once code footprint grows beyond L1i capacity—through heavy macro expansion, aggressive inlining, or deeply nested dispatch—instruction fetches spill to L2, inserting front-end bubbles even when data hits L1d.

## What breaks in production

Monolithic request handlers compiled with aggressive template expansion, unrolled codecs, or huge generated state machines frequently exceed L1i capacity during peak traffic. Profiling shows elevated front-end bound cycles and instruction-cache misses even when CPU utilization looks moderate and heap allocations are low. On simultaneous multithreading (SMT) cores where two hardware threads share L1i and L1d, a noisy sibling thread executing a code-heavy workload can thrash L1i entries out from under a latency-sensitive handler, pushing P99 tail latency up without changing algorithmic complexity.

## Common mistakes

- Treating L1 cache misses as purely data-related and ignoring L1i thrashing from bloated hot-path binaries or over-inlined generic wrappers.
- Assuming L1 capacity scales automatically with core count when L1i and L1d remain strictly per-core private budgets of tens of kilobytes.
- Over-inlining rarely taken error paths into hot loops, pushing the cold branches into the same L1i lines as the fast path.

## In practice

Keep hot loops compact and separate cold error-handling or logging paths into out-of-line helpers so the common path stays resident in L1i. When hardware performance counters report high front-end instruction starvation (`ICACHE` or `L1I` misses), measure binary size on the hot call graph before tweaking data structures.

## Check yourself

1. Why do modern processors split L1 into L1i and L1d instead of sharing one unified L1 cache?
2. How does a VIPT L1 cache hide TLB translation latency during a load instruction?
3. What production symptoms point to L1i thrashing rather than L1d data misses?
