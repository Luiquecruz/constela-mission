# Amortized Analysis of Dynamic Arrays

A naive look at dynamic arrays raises a puzzle: whenever the backing buffer fills up, allocating a larger block and copying `N` existing elements takes $\Theta(N)$ time, yet appending to a list across a request loop is treated as $O(1)$ per step. **Amortized analysis** bridges that gap by averaging expensive occasional operations over a full sequence of cheap ones.

You need: Omega and Theta Asymptotic Bounds.

## Aggregate Cost Across Geometric Doubling

Suppose an array starts with capacity `1` and doubles capacity (`growthFactor = 2`) whenever `size === capacity`. Most appends simply write one element into the next free slot at cost `1`. Resize spikes happen only when `size` reaches powers of two (`1, 2, 4, 8, ...`). When `size = 2^k` triggers a resize, pushing the new element requires copying all `size` existing elements plus writing the incoming element (`stepCost = size + 1`).

Summing all copy operations across `N` total appends forms a clean geometric series:

`1 + 2 + 4 + ... + (N / 2) < N`

Adding `N` normal element writes gives fewer than `2N` total writes across `N` appends—so the **amortized cost per append** is bounded strictly below `2`, or $O(1)$ amortized regardless of how large `N` grows. Notice that resizing by a fixed constant increment (such as `+10` slots every time) breaks this guarantee and collapses into $O(N^2)$ total writes.

## The Accounting (Banker's) Method

Instead of summing everything after the fact, the **accounting method** assigns a fixed synthetic credit charge per operation (`creditPerAppend`). Cheap appends cost `1` write and deposit the leftover credits (`creditPerAppend - 1`) in a virtual bank balance; expensive resizes withdraw `size` extra credits to pay for copying old items. If `balance` starts at `0` and never drops below `0` at any append (`minBalance >= 0`), that constant credit proves an $O(1)$ amortized upper bound! Under capacity doubling from `1`, charging `3` credits per append keeps `minBalance >= 0`, whereas `2` credits dips negative (`-6`) on early resizes before building enough reserve.

## What breaks in production

Real-time audio pipelines, telemetry buffers, and P99-sensitive RPC handlers frequently push items into an unreserved dynamic array under tight latency budgets. Even though the *amortized* cost is $O(1)$, the individual append that crosses a million-element capacity cliff stalls for milliseconds copying megabytes of elements and exhausting the garbage collector or allocator. Worse, picking a linear growth step (`+1,024` slots) turns batch ingestion into silent $O(N^2)$ CPU saturation.

## Common mistakes

- Omitting the `size` element copy writes during a reallocation and counting only `1` write per append, which hides both resize spikes and accounting deficits.
- Confusing **amortized $O(1)$** with **worst-case $O(1)$ per step**, overlooking single-request latency spikes when a multi-megabyte buffer doubles.
- Resizing dynamic buffers by a constant fixed increment instead of a multiplicative geometric factor, triggering $O(N^2)$ cumulative copy overhead.

## In practice

Use dynamic arrays with geometric growth for general collections, and measure both amortized writes and `maxSingleAppendCost`. On latency-critical endpoints where a single multi-millisecond resize stall threatens P99 SLOs, preallocate exact or upper-bound capacity upfront or cap per-slice chunk sizes with segmented buffers.

## Check yourself

1. Why do `1 + 2 + 4 + ... + N/2` copies across doubling resizes stay strictly under `N` total copy writes?
2. Under doubling growth from `capacity = 1`, why do `3` credits per append maintain a non-negative accounting balance while `2` credits dip negative?
3. Why does amortized $O(1)$ not protect an endpoint from an occasional P99 resize stall?
