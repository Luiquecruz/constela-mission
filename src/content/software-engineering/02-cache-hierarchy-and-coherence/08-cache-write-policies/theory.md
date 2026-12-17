# Cache Write Policies: Write-Through and Write-Back

Reading from cache is conceptually straightforward, but writing introduces a fundamental question: when a core modifies cached bytes, when does that change reach lower cache levels and DRAM, and what happens if the modified address is not yet present in cache? Hardware write policies govern that durability, bus traffic, and tail-latency trade-off.

You need: Cache Replacement Policies: LRU and FIFO.

## Write-Through vs. Write-Back

Under **write-through**, every store updates both the cache line and the next lower memory level (often buffered through a small **write buffer** or write-combining queue so the core does not stall immediately). Memory below always stays consistent with L1d, simplifying recovery and eviction—evicting a clean line requires zero write traffic. However, repeated writes to the same counter or accumulator still generate bus traffic on every update, saturating interconnect and DRAM bandwidth under write-heavy loops.

Under **write-back**, stores update only the cache line and flip a **dirty bit** on that line's metadata. Subsequent writes to the same line hit silently in L1d without touching L2, L3, or DRAM. The modified line is written back to lower memory only when evicted by replacement or flushed by a coherence request. Modern CPU data caches overwhelmingly use write-back because coalescing thousands of writes into one eventual writeback slashes memory bandwidth consumption.

## Write-Allocate vs. Write-No-Allocate and Non-Temporal Stores

When a store misses in cache, two allocation policies exist:

- **Write-allocate (fetch-on-write):** Pull the full 64-byte line from lower memory into cache, then overwrite the target bytes (standard pairing with write-back so future reads/writes hit locally).
- **Write-no-allocate (write-around):** Forward the write directly toward lower memory without polluting the cache with a read-for-ownership fetch (commonly paired with write-through).

When an application writes gigabytes of sequential data that will not be read again soon—such as zeroing huge buffers, copying telemetry streams, or writing checkpoints—standard write-allocate caches waste bandwidth fetching old 64-byte lines from DRAM just to overwrite every byte, while evicting hot working data. CPUs expose **non-temporal (streaming) store** instructions (such as x86-64 `MOVNTI`/`MOVNTQ` or ARM64 `STNP`) that combine writes in write-combining buffers and stream straight to memory without polluting L1/L2/L3.

## What breaks in production

Large bulk memory operations (`memcpy`, huge buffer initialization, or log compaction bursts) using normal write-back + write-allocate stores can trigger **writeback storms** and cache pollution. First, reading every destination cache line before overwriting it doubles DRAM traffic (read-for-ownership plus dirty eviction). Seconds later, evicting thousands of dirty lines stalls memory controllers and starves concurrent API threads needing clean DRAM reads, spiking P99 latency across the host.

## Common mistakes

- Assuming write-back caches lose writes inside normal user processes when coherence protocols ensure any reader sees the dirty line regardless of DRAM lag.
- Ignoring dirty eviction pressure when bulk initialization routines touch megabytes of fresh pages without non-temporal hints.
- Confusing CPU cache write-back with durable disk persistence, forgetting that dirty CPU cache lines are still volatile until flushed to non-volatile media.

## In practice

Keep repeated counter and state updates in write-back cached structures so writes coalesce locally, and use runtime or library bulk-copy primitives tuned with streaming/non-temporal stores when writing massive cold buffers that will not be read back immediately.

## Check yourself

1. Why does write-back typically pair with write-allocate while write-through often pairs with write-no-allocate?
2. What is the purpose of a dirty bit on a write-back cache line?
3. How do non-temporal streaming stores prevent cache pollution during massive sequential buffer writes?
