# The Three Cs: Compulsory, Capacity, and Conflict Misses

Saying a service has "too many cache misses" does not tell you how to fix it. Cache misses fall into distinct physical categories—the classic **Three Cs** (compulsory, capacity, and conflict), plus coherence misses on multicore systems—and each category responds to a completely different engineering remedy.

You need: Cache Write Policies: Write-Through and Write-Back.

## Compulsory (Cold) Misses

A **compulsory miss** (also called a **cold miss**) happens on the very first access to a memory block that has never been loaded into the cache. Even an infinitely large, fully associative cache still suffers compulsory misses on cold startup or newly allocated pages.

You cannot eliminate compulsory misses through larger caches or higher associativity. Instead, you amortize them via **spatial locality** (packing related data into the same 64-byte line so one cold fetch loads multiple useful fields) and hide their latency with **hardware or software prefetching** before the data is needed.

## Capacity and Conflict Misses

A **capacity miss** occurs when the cache simply cannot hold all blocks needed by the active working set, so lines evicted earlier must be fetched again later. Reducing capacity misses requires shrinking the working set (hot/cold splitting, tighter integer encodings, dropping unused padding) or **loop tiling** so each phase operates on a subset small enough to stay resident in L1 or L2.

A **conflict miss** occurs in a direct-mapped or set-associative cache when multiple active addresses map to the exact same cache set and exceed that set's associativity (`ways`), evicting live lines even while other sets sit empty. Conflict misses vanish if you raise associativity, pad power-of-two array strides (shifting rows off colliding sets), or copy strided sub-blocks into contiguous packed tiles.

## Adding the Fourth C: Coherence Misses

On multicore processors, sharing a cache line adds **coherence misses** (communication misses): one core invalidates a line held by another core when writing to it. True sharing arises when threads genuinely coordinate over the same variable; **false sharing** arises when unrelated fields share a 64-byte line.

## What breaks in production

Teams often try to fix latency spikes by moving workloads onto servers with larger L3 caches, expecting misses to drop. If the underlying problem is power-of-two stride conflict thrashing or multicore false sharing, upgrading from a 32 MiB L3 to a 64 MiB L3 changes nothing—set collisions and coherence invalidations still hammer the same lines while infrastructure bills rise.

## Common mistakes

- Blaming cache size (capacity misses) when power-of-two array widths or parallel columns collide into the same cache sets (conflict misses).
- Expecting larger caches to remove cold misses on one-pass streaming data where spatial density or prefetching is what actually matters.
- Diagnosing multicore invalidation misses as capacity misses instead of checking for shared writes on the same 64-byte line.

## In practice

Classify misses before optimizing: cold one-pass scans need denser packing and prefetching; multi-pass thrashing needs smaller working sets or tiling; power-of-two stride regressions need stride skewing or tile packing; and cross-core write ping-ponging needs padding or thread-local aggregation.

## Check yourself

1. Why do compulsory misses still happen even in a hypothetical infinite-capacity cache?
2. How can you distinguish a capacity miss from a conflict miss?
3. Why does upgrading to a larger L3 cache fail to cure conflict misses or coherence misses?
