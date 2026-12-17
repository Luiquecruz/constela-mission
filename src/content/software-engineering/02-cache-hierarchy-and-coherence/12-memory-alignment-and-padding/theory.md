# Memory Alignment and Padding Against False Sharing

Compilers automatically insert padding bytes inside structs to honor CPU **natural alignment** rules, and engineers can intentionally inject **cache-line alignment** to isolate concurrently written fields onto separate 64-byte coherence lines. Understanding exact offset and tail-padding math eliminates both silent memory bloat and multicore false sharing.

You need: False Sharing in Multicore Systems.

## Natural Alignment and Tail Padding

Most CPUs require or strongly prefer each primitive field of alignment `A` (such as `4` bytes for 32-bit integers or `8` bytes for 64-bit pointers) to sit at a memory offset divisible by `A`. When laying out fields sequentially from offset `0`:

- **Field offset:** Advance the cursor up to the next multiple of the field's alignment: `ceil(cursor / align) * align`. Any skipped bytes become **internal padding**.
- **Struct alignment:** Equals the maximum alignment of all fields inside the struct.
- **Tail padding:** Round the final cursor up to the next multiple of `structAlign` (`ceil(cursor / structAlign) * structAlign`) so every element in a contiguous array of structs also starts naturally aligned.

Reordering fields from largest alignment down to smallest shrinks internal and tail padding dramatically without changing a single field type.

## Isolating Hot Counters onto Separate Cache Lines

When two fields will be updated concurrently by different threads (such as `producerHead` and `consumerTail` in a lock-free ring buffer, or `workerA` and `workerB` counters), keeping them naturally aligned at 8-byte offsets leaves them inside the same 64-byte cache line (`cacheLine = floor(offset / 64) = 0`). Raising each hot field's effective alignment to at least `lineSizeBytes` (`64` or `128`) forces its offset onto a fresh cache-line boundary—and tail padding rounds the struct to a multiple of `lineSizeBytes` so neighboring array elements never share a cache line either.

## What breaks in production

Naive struct field ordering in high-volume event records—such as `[bool, long, byte, long, byte]`—can silently inflate every record from 24 bytes to 40 bytes, wasting 40% of precious L2/L3 cache capacity across millions of records. Conversely, forgetting cache-line alignment on shared worker structs turns multi-core scaling upside down as threads ping-pong the same line.

## Common mistakes

- Forgetting cache-line isolation padding between hot concurrent fields (or forgetting tail padding at struct alignment), leaving adjacent fields or array neighbors on the same 64-byte line.
- Ordering fields `[1B, 8B, 1B, 8B]` inside dense arrays, creating repeated internal alignment holes.
- Padding every single field in a read-mostly struct to 64 bytes, exploding memory footprint and causing severe L1/L2 capacity misses.

## In practice

Sort read-mostly record fields from largest alignment to smallest to pack more entries per cache line, and apply explicit cache-line alignment (`alignas(64)` / `FieldOffset` / manual padding) selectively on fields written concurrently by separate threads.

## Check yourself

1. What are the field offsets, total size, and padding bytes of `[1B (align 1), 8B (align 8), 1B (align 1)]` versus `[8B, 1B, 1B]`?
2. Why does a struct add tail padding up to a multiple of its largest field alignment?
3. Why must cache-line isolation also round total struct size up to a multiple of `lineSizeBytes` when structs sit in an array?
