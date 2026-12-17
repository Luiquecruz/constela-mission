# Open Addressing, Linear Probing, and Robin Hood Hashing

Separate chaining chases heap pointers on every collision. **Open addressing** stores all `(key, value)` entries directly inside one flat contiguous slot array, trading separate chains for deterministic sequential slot **probing** that fits neatly inside L1d cache lines.

You need: Hash Collisions and Separate Chaining and Spatial Locality and Contiguous Memory.

## Linear Probing and Tombstone Deletions

In **linear probing**, each key starts at `home = hash(key) % capacity` and steps forward slot by slot `(home + dist) % capacity` until finding either `key` or an empty slot. Reading adjacent slots lands directly in the same 64-byte cache line fetched at `home`, making short probes far faster than chasing bucket pointers.

Deleting an entry in open addressing hides a subtle trap: resetting a deleted slot directly back to `EMPTY` breaks lookup chains for any colliding key placed *after* that slot, causing `get` to stop early and report false misses! Instead, deletion marks the slot as a **tombstone** (`DELETED`): lookups continue probing across tombstones, while subsequent insertions can reuse tombstone slots to reclaim space.

## Robin Hood Hashing and Variance Reduction

Plain linear probing suffers from **primary clustering**: long contiguous runs form, giving lucky keys `0` probe steps while unlucky keys suffer dozens of probes. **Robin Hood hashing** tracks each slot's **Probe Sequence Length** (`psl` = distance from its own home bucket) and evens out variance on insertion:

- Whenever an incoming entry's current probe distance `dist` exceeds the occupant's `slot.psl` (`slot.psl < dist`), the newcomer "steals" the slot (`swaps++`), drops into it with `psl = dist`, and pushes the richer occupant forward along the probe chain (`dist = slot.psl + 1`).
- Because slots keep non-decreasing probe distances away from a home region, **lookups can terminate early** as soon as an occupied slot has `slot.psl < dist` without scanning all the way to an `EMPTY` slot.

## What breaks in production

Custom caches and symbol tables built with naive linear probing frequently break in production right after heavy delete churn: engineers either wipe deleted slots to `EMPTY` (silently hiding existing keys mid-probe-chain) or forget to cap or clean tombstones, leaving probe chains crawling across dead tombstone slots until lookups degenerate into full-table $O(N)$ scans.

## Common mistakes

- Clearing a deleted open-addressing slot directly back to `EMPTY` instead of writing a `TOMBSTONE` marker, severing probe chains for later colliding keys and silently losing live entries on lookup.
- Updating a key's value by inserting into the first encountered `TOMBSTONE` before verifying whether `key` already sits further down the probe sequence.
- Leaving Robin Hood `get` scanning past slots with `slot.psl < dist` or forgetting to re-anchor `dist` when swapping occupants during insertion.

## In practice

Choose open addressing (or SIMD-accelerated SwissTables in modern standard libraries) for high-throughput maps where cache efficiency matters, use Robin Hood or backward-shift deletion to cap worst-case probe distance, and rehash whenever `size + tombstones` crowds table capacity.

## Check yourself

1. Why does erasing a key by setting its slot to `EMPTY` break lookups for keys inserted later along the same probe run?
2. How does Robin Hood swapping shrink worst-case lookup tail latency compared to plain linear probing?
3. Why can a Robin Hood lookup stop and declare a miss the moment `slot.psl < currentDist`?
