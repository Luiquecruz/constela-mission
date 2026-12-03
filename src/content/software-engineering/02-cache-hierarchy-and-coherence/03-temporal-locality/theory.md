# Temporal Locality in Practice

Fast caches only accelerate programs that access data predictably. The first pillar of cache-friendly behavior is **temporal locality**: once the CPU reads or writes a memory location, it is likely to access that exact same location again in the near future, so keeping it inside L1 or L2 turns expensive DRAM trips into single-nanosecond hits.

You need: Private L2 and Shared L3 Caches.

## Working Sets and Capacity Cliffs

Every workload has an **active working set**—the distinct bytes touched repeatedly during a phase of execution. When that working set fits inside L1 (tens of KiB) or L2 (hundreds of KiB to a few MiB), hit rates stay near 99%. When the working set grows just slightly past a cache level's capacity—especially under LRU-like replacement—throughput falls off a sharp **capacity cliff**, because lines loaded early in a pass are evicted right before the next pass requests them again.

Consider scanning a 16 MiB array twice in a loop when L3 is 12 MiB: on the second pass, the start of the array has already been pushed out by the tail of the first pass, causing 100% cache misses on both iterations.

## Loop Tiling (Cache Blocking)

**Loop tiling** (or **blocking**) restores temporal locality by restructuring iterations so each sub-problem's working set fits entirely inside L1 or L2 before moving to the next chunk. Instead of sweeping across an entire large matrix or hash index before reusing an element, blocked algorithms process a small tile (for example 64 × 64 elements) completely while all tile lines remain hot in L1d/L2.

Temporal locality also governs service architecture: reusing a compact connection pool, pre-parsed routing table, or hot ring buffer keeps the same cache lines warm across thousands of requests, whereas allocating fresh per-request scratch objects forces constant cold writes and evictions.

## What breaks in production

A real-time pricing engine or feature-flag evaluator often performs brilliantly in staging with a 500 KiB rule set that fits comfortably inside L2. Months later, product growth pushes the active rule table past L3 capacity. Suddenly, every single request triggers DRAM fetches across hot inner loops, doubling or tripling P99 latency without any change to Big-O complexity, lock contention, or request volume.

## Common mistakes

- Assuming LRU caches degrade gracefully past capacity when full-scan loops larger than the cache suffer near-zero reuse and constant eviction thrashing across every iteration.
- Optimizing inner arithmetic while processing large arrays in full-dataset passes instead of tiling blocks so every working subset stays resident inside L1d or L2.
- Allocating short-lived intermediate buffers per iteration instead of reusing a single small hot buffer that stays warm in L1d across requests.

## In practice

Measure your hot loop's active byte footprint (`items * bytes_per_item`) and compare it against private L2 capacity. When a multi-pass algorithm exceeds L2, split the pass into cache-sized tiles or fuse adjacent passes over the same records so data is reused while still hot in cache.

## Check yourself

1. Why does scanning a 16 MiB array repeatedly through a 12 MiB LRU cache produce a sudden capacity cliff instead of partial reuse?
2. How does loop tiling convert an L3/DRAM-bound pass into an L1/L2-resident computation?
3. Why does reusing a single small scratch buffer improve temporal locality compared to allocating a new buffer per request?
