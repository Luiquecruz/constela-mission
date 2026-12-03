# False Sharing in Multicore Systems

Scaling an application across 16 or 64 CPU cores should make independent per-thread work run proportionally faster. Yet developers often watch multicore benchmarks slow down dramatically as more threads join, even when threads never touch the same variable and use zero locks. The culprit is almost always **false sharing**.

You need: Cache Line Anatomy: The 64-Byte Standard and Average Memory Access Time (AMAT).

## Coherence Operates on Cache Lines, Not Variables

CPU cache coherence tracks ownership at the granularity of an entire cache line (commonly 64 bytes on x86-64 and server Arm designs, or 128 bytes on some Arm implementations), never at the level of individual 4-byte or 8-byte fields. Suppose Thread 0 increments `counters[0]` at byte offset `0`, while Thread 1 increments `counters[1]` at byte offset `8`. Logically, the two variables are completely independent. Physically, both sit inside the same 64-byte cache line.

Whenever Core 0 writes `counters[0]`, the coherence protocol demands exclusive ownership of the whole line and invalidates Core 1's copy. Microseconds later, Core 1 writes `counters[1]`, misses because its line was invalidated, stalls waiting for Core 0 to write back or forward the line, and invalidates Core 0 in return. The single cache line bounces back and forth across the cross-core interconnect like a hot potato—**cache-line ping-ponging**—serializing parallel cores into cross-socket memory traffic.

## Eliminating False Sharing

Two patterns eliminate false sharing cleanly:

1. **Thread-local accumulation:** Keep counters, histograms, or ring-buffer cursors inside thread-local variables during hot loops, merging into a shared array only once per batch or request.
2. **Cache-line padding / alignment:** When distinct threads must update slots in a shared array or struct concurrently (such as a lock-free SPSC ring buffer's `head` and `tail` indices), align and pad each hot slot to at least one full cache line (64 or 128 bytes) so concurrent writers never share a coherence unit.

## What breaks in production

A metrics middleware storing an array of per-worker atomic request counters (`long[numWorkers]`) routinely hits severe latency collapse when deployed on high-core-count VMs. Every request increments a contiguous 8-byte slot adjacent to seven other workers' slots, turning lock-free atomic increments into relentless cross-core cache invalidations. Adding more worker threads counterintuitively drops total requests per second while driving interconnect traffic and CPU cycles per request up several fold.

## Common mistakes

- Assuming lock-free code or atomic per-thread slots in a contiguous array cannot contend as long as each thread writes its own index.
- Measuring scalability only on small 2-core development laptops, hiding severe false-sharing collapse on 32-core or 64-core production hosts.
- Padding only one shared field while leaving an adjacent hot struct field inside the same 64-byte line.

## In practice

Use thread-local state wherever threads do not need instant cross-core visibility, and explicitly pad shared producer/consumer indices or worker slots to cache-line width (matching the target architecture's destructive interference size, such as 64 or 128 bytes). Verify scalability by plotting throughput per thread from 1 core up to full socket count.

## Check yourself

1. Why do two threads writing completely separate 8-byte variables still invalidate each other's L1d cache?
2. Why does false sharing often get worse—not better—when you add more CPU cores?
3. Compare thread-local batching versus cache-line padding as solutions to false sharing.
