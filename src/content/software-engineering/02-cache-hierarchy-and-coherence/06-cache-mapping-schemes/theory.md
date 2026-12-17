# Cache Mapping: Direct-Mapped and Set-Associative

When a CPU searches L1d or L2 for a byte address, it cannot scan thousands of cache lines sequentially—that would consume far too many comparators and too much power. Instead, hardware uses **cache mapping** to route each address straight to one small bucket (**set**) using bit slicing of the address itself.

You need: Cache Line Anatomy: The 64-Byte Standard.

## Tag, Set Index, and Block Offset

Any power-of-two cache geometry is defined by three integers: total `cacheSizeBytes`, `lineSizeBytes`, and associativity `ways`. The number of sets is `setCount = cacheSizeBytes / (lineSizeBytes * ways)`, and every address partitions cleanly from right to left into three fields:

- **Block offset** (`address % lineSizeBytes`): selects the byte inside the line.
- **Set index** (`floor(address / lineSizeBytes) % setCount`): picks the single cache set allowed to store this line.
- **Tag** (`floor(address / (lineSizeBytes * setCount))`): identifies which memory region currently occupies a way inside that set.

Three mapping topologies sit on this continuum:
- **Direct-mapped (`ways = 1`):** Every address maps to one exact slot. Lookup needs only one comparator, yet two hot addresses landing on the same set constantly evict each other.
- **N-way set-associative (`1 < ways < totalLines`):** Each set holds `N` slots (commonly 8-way to 16-way in L1/L2/L3), searching `N` tags in parallel while slashing conflict misses.
- **Fully associative (`setCount = 1`):** `setIndex` collapses to `0`, letting any line sit anywhere, used only in tiny structures like TLBs because parallel tag comparison across hundreds of lines burns prohibitive energy.

## Why Power-of-Two Strides Collide

Because `setIndex` comes from the middle bits of the address (`lineIndex % setCount`), stepping through memory at multiples of `setCount * lineSizeBytes` (such as 4 KiB or 32 KiB strides) produces the **exact same `setIndex`** on every step. Even in an empty 32 KiB 8-way cache, touching 9 distinct pages separated by 4 KiB forces all 9 lines into set `0`, causing severe thrashing while sets `1..63` sit completely idle.

## What breaks in production

Image processors, column-oriented analytics engines, and matrix kernels often allocate parallel buffers sized at clean powers of two (4,096 or 65,536 bytes). Walking matching indices across nine or more parallel arrays—or down columns separated by a power-of-two stride—maps every element onto the exact same L1d set, triggering catastrophic **conflict thrashing** and collapsing throughput even when total working data is a tiny fraction of cache capacity.

## Common mistakes

- Assuming conflict misses cannot occur as long as total working bytes stay comfortably below total cache capacity, ignoring set-index collisions across strided addresses.
- Counting repeated accesses to the same `(setIndex, tag)` pair as multiple distinct occupants overflowing a set's `ways`.
- Using 32-bit bitwise shifts on 64-bit addresses in high-level simulators instead of integer floor and modulo arithmetic that handles large addresses safely.

## In practice

Check array dimensions and struct strides when profiling unexplained L1d/L2 misses on small data sets. Padding power-of-two row strides by a single 64-byte cache line (stride skewing) spreads consecutive rows across different sets and eliminates set aliasing immediately.

## Check yourself

1. For a 32 KiB, 8-way cache with 64-byte lines, how many sets exist and which bit positions form the set index?
2. Why does a fully associative cache always yield `setIndex = 0`?
3. How can accessing nine 64-byte lines cause conflict misses in an 8-way 32 KiB cache holding only 576 bytes of hot data?
