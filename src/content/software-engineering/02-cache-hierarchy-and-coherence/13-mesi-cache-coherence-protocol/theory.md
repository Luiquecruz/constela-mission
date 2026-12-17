# Multicore Cache Coherence: The MESI Protocol

Every CPU core keeps its own private L1d and L2 caches. If Core 0 modifies a cached line in its private L1d while Core 1 holds an older copy of the same address in its own L1d, hardware must guarantee that Core 1 never observes stale data indefinitely. Multicore processors solve this via **cache coherence protocols**, with **MESI** as the foundational four-state machine.

You need: Cache Write Policies: Write-Through and Write-Back and False Sharing in Multicore Systems.

## The Four MESI States

Every cache line in a core's private cache sits in one of four states (extensions like MOESI and MESIF add a fifth optimization state for direct cache-to-cache forwarding, building on the same four transitions):

- **M (Modified):** This core holds the *only* cached copy, and it is dirty relative to lower shared memory. Writes hit silently with zero bus traffic; a remote read forces a writeback before transitioning to Shared.
- **E (Exclusive):** This core holds the *only* cached copy, and it matches main memory cleanly. A local write silently promotes `E -> M` with **zero bus transactions**, saving coherence traffic on thread-private data.
- **S (Shared):** Multiple cores may hold identical clean copies simultaneously. Reads hit locally, while a write must broadcast an invalidation to every other sharer before becoming `M`.
- **I (Invalid):** This line copy is absent or invalidated; any read or write misses and issues a coherence bus transaction.

## Coherence Traffic and Write Upgrades

Tracing state transitions reveals why single-threaded data runs fast while shared mutable data stalls:

1. **Private write fast path (`I -> E -> M`):** Core 0 reads an uncached line (`I -> E`), then writes to it (`E -> M`). Only one bus transaction occurs for the initial read; the write upgrade is completely silent.
2. **Write upgrade storm (`S -> M`):** If three cores hold a line in `S` and one core writes, the writer must broadcast an invalidation across the interconnect, forcing *every* other sharer to transition `S -> I` before the write commits.

## What breaks in production

When multiple worker threads share a single flag or mutex word alongside hot metadata in a tight loop, every write forces `S -> M` invalidation broadcasts across all cores holding that line, while remote reads from `M` lines force writebacks and downgrades to `S`. On large multi-socket servers, coherence broadcasts saturate the cross-core ring or mesh interconnect, causing system-wide latency jitter even for unrelated requests.

## Common mistakes

- Broadcasting a bus transaction on an `E -> M` upgrade when Exclusive state specifically allows silent local promotion to Modified.
- Invalidating only one remote sharer instead of *every* core holding `S` or `E` on a write, violating the single-writer invariant.
- Forgetting the writeback when another core reads a line currently held in `M` state by a peer core.

## In practice

Keep thread-private working state in `E`/`M` inside each core's private L1/L2 without sharing writes, minimize cross-core mutable flags, and use read-mostly snapshots so concurrent readers remain happily in `S` without generating invalidation traffic.

## Check yourself

1. Why does the `E` (Exclusive) state exist instead of loading every read straight into `S` (Shared)?
2. What happens to Core 0's `M` line and total writebacks when Core 1 issues a read to that same line?
3. Why must a write to a line in `S` state emit a bus transaction even though the data is already present in local L1d?
