# Dynamic Array Growth Factors and Reallocation

Every resizable array balances two competing resources: **CPU copy overhead** from repeated reallocations versus **memory waste** from unused trailing capacity. Choosing between a `1.5×` growth factor, a `2×` growth factor, or upfront preallocation reshapes both allocator fragmentation and peak resident memory.

You need: Primitive Contiguous Arrays in Hardware and Amortized Analysis of Dynamic Arrays.

## Comparing 1.5× vs. 2× Geometric Growth

When a buffer of capacity `C` overflows, multiplying capacity by factor `k > 1` yields `nextCapacity = max(C + 1, floor(C * k))`. Taking the maximum with `C + 1` prevents tiny capacities (such as `C = 1` under `k = 1.5`) from stalling at `floor(1.5) = 1`. Across large collections:

- **Doubling (`k = 2.0`):** Triggers fewer resizes and fewer cumulative element copies (`~N` total copies to reach `N` elements), yet up to **50%** of the final buffer can sit empty right after a resize (`wastedSlots = finalCapacity - targetSize`). Moreover, with `2×` growth, the sum of all previously freed blocks (`1 + 2 + 4 + ... + N/2 = N - 1`) is strictly smaller than the new `2N` block, preventing the allocator from reusing coalesced earlier chunks.
- **Sub-doubling (`k = 1.5`):** Performs more frequent resizes and copies more cumulative elements (`~2N` total copies), yet caps maximum trailing slack around **33%** and allows previously freed adjacent chunks eventually to exceed the newly requested block size—letting allocators reuse freed arenas instead of continually expanding virtual address space.

## Preallocating Known Sizes

When a parser, query executor, or serializer knows the item count before filling a collection (`preallocatedCapacity = targetSize`), passing an explicit initial capacity reduces `resizeCount` and `totalCopiedElements` to **exact zero** while lowering `wastedSlots` to zero.

## What breaks in production

Ingesting 10,000,000 log lines or serialization frames into an initially empty dynamic array with default growth wastes both CPU and RAM simultaneously. Not only does the buffer copy millions of references during late doublings, crossing a `16 MiB` capacity boundary triggers an `8 MiB` allocation jump whose peak memory temporarily holds both old (`16 MiB`) and new (`32 MiB`) buffers at once—pushing memory-constrained containers over cgroup limits and triggering sudden OOM kills.

## Common mistakes

- Computing `Math.floor(capacity * factor)` without taking `max(capacity + 1, ...)`, leaving small buffers like `capacity = 1` with `factor = 1.5` stuck in an infinite or stalled capacity loop.
- Ignoring transient `1.5x` peak RAM spikes during large reallocations, when both the old backing array and newly allocated array must stay alive simultaneously while copying.
- Skipping explicit preallocation (`new Array(n)` or `EnsureCapacity(n)`) even when the exact input batch length is already available upfront.

## In practice

Preallocate dynamic buffers whenever target cardinality or a tight upper bound is known before populating a loop. For open-ended streams, use `1.5×`–`2×` geometric growth, prefer `1.5×` in memory-tight runtimes that benefit from arena reuse, and monitor transient double-allocation peaks near container memory ceilings.

## Check yourself

1. Why does `max(capacity + 1, floor(capacity * 1.5))` matter when starting from `capacity = 1`?
2. Why can an allocator coalesce and reuse earlier freed blocks under `1.5×` growth more easily than under `2×` growth?
3. How much temporary memory do the old and new buffers occupy together during the middle of a reallocation copy?
