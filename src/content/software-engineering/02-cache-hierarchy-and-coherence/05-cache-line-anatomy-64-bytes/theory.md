# Cache Line Anatomy: The 64-Byte Standard

CPU caches do not move individual bytes between levels—they move fixed-size aligned blocks called **cache lines**. Understanding how byte addresses map onto 64-byte lines explains why sequential reads coalesce into one bus transfer while unaligned spans straddle extra lines and inflate memory traffic.

You need: Spatial Locality and Contiguous Memory.

## Line Alignment and Index Arithmetic

On mainstream x86-64 and server Arm processors, a cache line is 64 bytes wide (though some Arm designs, such as Apple Silicon, use 128-byte lines). Every physical address splits into two parts at the cache-line boundary:

- **Cache line index:** `Math.floor(byteAddress / lineSizeBytes)` identifies which aligned `lineSizeBytes`-byte block owns that byte.
- **Byte offset within line:** `byteAddress % lineSizeBytes` locates the byte inside the line (`0..63` for 64-byte lines).

If a loop reads byte `64`, `68`, `72`, and `76`, all four accesses resolve to line index `1`. After the first read pulls line `1` from lower cache or DRAM into L1d, the next three hit immediately without issuing another memory-bus transfer. Even when software asks for a single byte, hardware still fetches and tracks the entire aligned 64-byte line.

## Split-Line Accesses and Strided Jumps

Problems appear when objects cross alignment boundaries or loops stride past `lineSizeBytes`:

- **Split-line span:** An 8-byte integer stored at address `60` occupies bytes `60..67`, straddling line `0` (`0..63`) and line `1` (`64..127`). One logical read forces two cache-line accesses (`lastLine - firstLine + 1 = 2`).
- **Strided jumps:** Stepping by 64 bytes or more per iteration hits a brand-new cache line every step, giving zero coalesced hits inside a single-line streaming buffer.

## What breaks in production

A binary network packet parser or telemetry decoder that reads unaligned 64-bit headers directly from arbitrary offsets routinely triggers split-line loads across cache boundaries. Under heavy ingress traffic, split-line reads not only issue twice as many L1d fills—some architectures incur multi-cycle store-to-load forwarding stalls or split-lock penalties across cache lines, pushing tail latency upward without changing request count.

## Common mistakes

- Checking only the start address alignment instead of checking whether `startAddress + byteLength - 1` crosses into the next cache line.
- Assuming a zero-byte read or empty slice triggers one cache line transfer instead of zero transfers.
- Counting every byte access as a separate bus transfer even when sequential accesses land in the same already-loaded cache line.

## In practice

Align hot struct headers and atomic fields to natural boundaries inside 64-byte lines, pack sequential records densely so loops coalesce multiple elements per line transfer, and avoid straddling cache-line boundaries on frequently read fields. When analyzing binary layouts or buffer serialization formats, compute first and last line indices explicitly to spot accidental boundary splits before they reach hot loops.

## Check yourself

1. Which aligned 64-byte cache line owns byte address `191`, and which owns `192`?
2. Why does a 16-byte struct placed at byte address `56` require two cache-line fetches instead of one?
3. How many line transfers does reading bytes `0, 8, 16, 128, 136` trigger in a single-line streaming model?
