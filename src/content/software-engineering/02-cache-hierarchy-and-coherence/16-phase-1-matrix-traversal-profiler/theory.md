# Phase 1 Project: Matrix Access Memory Profiler

Across this module and the preceding CPU execution module, you saw how clock cycles, contiguous memory, 64-byte cache lines, set-associative mapping, LRU eviction, and AMAT interact to determine real execution latency. Now you bring every piece together into a deterministic **matrix traversal memory profiler**.

You need: Cache Replacement Policies: LRU and FIFO, Average Memory Access Time and Hardware and Software Prefetching.

## Row-Major Physical Addressing

Most systems languages and runtimes lay out 2D matrices in **row-major order**: all elements of row `0` sit contiguously in memory, followed immediately by row `1`, and so on. Given `rows`, `cols`, and `elementBytes`, element `(r, c)` starts at byte offset:

`address(r, c) = (r * cols + c) * elementBytes`

Notice that row strides scale by `cols`, never `rows`. When a loop traverses row-major (`r` outer, `c` inner), addresses step forward sequentially by `elementBytes`, coalescing multiple neighboring elements per 64-byte cache line. When a loop traverses column-major (`c` outer, `r` inner) across a wide row stride, consecutive accesses jump by `cols * elementBytes`, risking repeated set collisions and evictions before the next column iteration returns.

## Turning Miss Counts into AMAT and Speedup

Simulating an N-way set-associative LRU cache over both traversals produces exact `hits` and `misses`. Combining those counts with `l1HitNs` and `ramLatencyNs` gives total latency (`accesses * l1HitNs + misses * ramLatencyNs`) and effective `amatNs = totalLatencyNs / accesses`. Dividing column-major total latency by row-major total latency yields the memory-hierarchy speedup ratio directly—quantifying why cache-aware loop ordering often outperforms micro-optimizing arithmetic.

## What breaks in production

Linear-algebra kernels, feature-scoring matrices, and columnar/row analytics queries routinely suffer order-of-magnitude latency regressions when an outer/inner loop order disagrees with the underlying memory layout. Under heavy load, column-major strides over row-major buffers thrash small L1d/L2 sets, turning every element read into a ~100 ns DRAM stall while CPU instructions retire at a tiny fraction of peak IPC.

## Common mistakes

- Computing row-major byte addresses with `r * rows + c` instead of `r * cols + c` on rectangular matrices (`rows !== cols`).
- Checking misses in total cache capacity without mapping each line to its set (`lineIndex % setCount`) and evicting via per-set LRU.
- Adding `l1HitNs` only on hits instead of every access (`accesses * l1HitNs + misses * ramLatencyNs`).

## In practice

Align hot inner loops with your runtime's native storage layout (row-major by default in most systems languages, or blocked/transposed tiles when algorithms must sweep both rows and columns), and validate cache miss rates alongside algorithmic complexity. Profiling simulated miss counts and AMAT alongside Big-O cost exposes hidden DRAM bottlenecks early before code hits production hardware.

## Check yourself

1. In a `4 × 16` row-major matrix of 8-byte values, how many bytes separate `(0, 0)` from `(1, 0)`?
2. Why can a 256-byte row-major matrix fit with only 4 compulsory misses in a 128-byte direct-mapped cache during row-major traversal, yet miss 100% of accesses during column-major traversal?
3. How do `totalLatencyNs` and `amatNs` relate to `hits`, `misses`, `l1HitNs`, and `ramLatencyNs`?
