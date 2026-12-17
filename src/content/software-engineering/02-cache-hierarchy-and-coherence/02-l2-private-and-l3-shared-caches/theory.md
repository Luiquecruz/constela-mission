# Private L2 and Shared L3 Caches

Because L1 caches hold only tens of kilobytes, real production services spill out of L1 constantly. Between tiny L1 SRAM and off-chip DRAM sit two larger cache layers—private L2 and shared L3—that absorb working sets spanning megabytes while balancing die area, interconnect hops, and multicore sharing.

You need: L1 Instruction and Data Caches.

## Private Unified L2 Caches

Unlike split L1, **L2** is typically a **unified** cache holding both instructions and data, ranging from roughly 256 KiB to 2 MiB per core with hit latencies around 4 ns (roughly 12 to 15 cycles). Because L2 is private to a single core on modern server processors, accesses do not traverse the cross-chip interconnect or suffer interference from unrelated cores running on the same socket.

L2 absorbs L1i spills from larger call graphs and L1d spills from mid-sized buffers, hash tables, or object graphs. Keeping a thread's active working set inside L2 preserves predictable latency even when L1 overflows.

## Shared L3 (Last-Level Cache) and Inclusion Policies

**L3**—often called the **Last-Level Cache (LLC)**—is shared across all cores on a die or core complex, reaching tens or hundreds of megabytes at roughly 12 to 25 ns latency. Rather than one monolithic bank, server CPUs slice L3 across cores and link slices over a ring bus or 2D mesh, so hitting a remote L3 slice costs extra interconnect hops.

Cache hierarchies manage copies across L1, L2, and L3 using one of three inclusion policies:

- **Inclusive:** Every line in L1/L2 also exists in L3. Simplifies coherence snooping (an L3 miss proves no core holds the line), at the cost of back-invalidating L1/L2 when L3 evicts a line and wasting combined cache capacity.
- **Exclusive:** A line resides in either L1/L2 or L3, never both, maximizing total effective capacity (common in several AMD EPYC generations), while requiring victim transfers from L2 down to L3 on eviction.
- **Non-Inclusive Non-Exclusive (NINE):** L3 neither guarantees inclusion nor enforces strict exclusion, balancing capacity efficiency with independent eviction control (used in many modern Intel server designs paired with snoop filters).

## What breaks in production

In multi-tenant container hosts or shared Kubernetes nodes, a batch analytics job or streaming compressor pinned to sibling cores on the same socket can flood the shared L3 cache with streaming reads, evicting the routing tables and hot session caches of a co-located latency-sensitive API service. This "noisy neighbor" LLC contention raises P99 response times dramatically even when CPU cores are not saturated and CPU throttling metrics look healthy.

## Common mistakes

- Assuming CPU pinning alone isolates cache performance when pinned cores still share the socket-wide L3 last-level cache and memory controllers.
- Sizing an in-memory cache or lookup table using total L1 + L2 + L3 sum on an inclusive hierarchy where L3 duplicates L1 and L2 contents.
- Ignoring NUMA and cross-chiplet boundaries, where accessing an L3 slice on another chiplet or socket adds interconnect latency.

## In practice

Profile working-set sizes against private L2 (hundreds of kilobytes to low megabytes) for latency-critical per-thread state, and use hardware cache-allocation technologies (such as Intel CAT or container/NUMA isolation) when co-locating batch jobs alongside tail-latency-sensitive services on shared hosts.

## Check yourself

1. Why does L2 typically store both instructions and data while L1 splits them?
2. Compare inclusive, exclusive, and NINE cache policies in terms of effective capacity and coherence snooping.
3. How can a batch container degrade an API service's P99 latency even when both run on separate dedicated CPU cores?
