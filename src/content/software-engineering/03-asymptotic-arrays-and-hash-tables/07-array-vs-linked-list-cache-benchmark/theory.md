# Contiguous Array vs. Linked List Cache Simulation

Two loops that touch the exact same `N` items in $\Theta(N)$ steps can differ by more than an order of magnitude in wall-clock runtime. Simulating both traversals through a single-line streaming transfer model and the AMAT latency formula reveals how **spatial coalescing** turns DRAM bottlenecks into L1d cache hits.

You need: Linked Lists and Pointer Chasing and Average Memory Access Time.

## Translating Memory Addresses into Cache Transfers

Consider traversing `itemCount` logical records under a `lineSizeBytes` cache line width (typically 64 bytes):

- **Contiguous Array (`[0, elementBytes, 2 * elementBytes, ...]`):** Adjacent 4-byte or 8-byte elements sit side by side. When `elementBytes = 4` and `lineSizeBytes = 64`, 16 consecutive elements share one cache line. Only the first read on a line incurs a bus transfer (`lineTransfers`); the next 15 reads resolve inside L1d (`coalescedHits`), cutting DRAM trips by 16×.
- **Scattered Linked List (`linkedNodeAddresses`):** Nodes allocated asynchronously sit at distant heap addresses. Because consecutive `node.next` pointers hop across distinct 64-byte boundaries, nearly every node forces a fresh `lineTransfer` even though total `accesses` (`N`) is identical.

## Computing Total Latency, AMAT, and Speedup

In a hardware pipeline, **every** memory access pays the `l1HitNs` tag-lookup cost regardless of whether it coalesces or misses, and each distinct `lineTransfer` additionally incurs the `ramLatencyNs` fetch penalty:

`totalLatencyNs = accesses * l1HitNs + lineTransfers * ramLatencyNs`
`amatNs = accesses === 0 ? 0 : totalLatencyNs / accesses`
`speedupRatio = arrayResult.totalLatencyNs === 0 ? 1 : linkedListResult.totalLatencyNs / arrayResult.totalLatencyNs`

Even for a small 16-element slice of 4-byte integers (`l1HitNs = 1`, `ramLatencyNs = 100`), a contiguous traversal spends `116 ns` (`7.25 ns` AMAT), whereas 16 scattered heap nodes spend `1,616 ns` (`101 ns` AMAT)—a **13.9× speedup** purely from memory layout before counting hardware prefetchers or SIMD parallelism.

## What breaks in production

Latency-critical request filters, dependency graphs, and AST evaluators often represent collections of thousands of objects as linked nodes or scattered heap boxes instead of contiguous flat arrays. Under production burst traffic, CPU profiling shows high cycles-per-instruction (CPI) and L1/L2 miss stalls even though big-O complexity is optimal $\Theta(N)$—because memory bandwidth and DRAM round-trips dominate execution time.

## Common mistakes

- Adding `l1HitNs` only on `coalescedHits` instead of every access (`accesses * l1HitNs + lineTransfers * ramLatencyNs`), misreporting linked-list AMAT as lower than L1 hit latency plus DRAM penalty.
- Passing mismatched `itemCount` and `linkedNodeAddresses.length` values without rejecting the inconsistent benchmark specification upfront.
- Assuming non-adjacent linked addresses can ever coalesce inside a single-line streaming model without counting distinct line-index transitions in traversal order.

## In practice

Profile data structures by cache-line transfers alongside instruction count. Whenever workloads sweep or reduce sequences repeatedly, flatten scattered pointer structures into packed contiguous arrays so `lineTransfers` stays bounded near `(itemCount * elementBytes) / lineSizeBytes`.

## Check yourself

1. Why do every access's `l1HitNs` cycles still apply even when a read triggers a `ramLatencyNs` miss penalty?
2. For 64 contiguous 4-byte integers and 64-byte lines, what fraction of reads produce coalesced hits?
3. What happens to `speedupRatio` as `elementBytes` approaches `lineSizeBytes` even in a contiguous array?
