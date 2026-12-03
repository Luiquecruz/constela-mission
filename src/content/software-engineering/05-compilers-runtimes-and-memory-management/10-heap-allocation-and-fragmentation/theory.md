# Heap Allocators, Free Lists, and Fragmentation

Call stacks only allocate LIFO buffers tied to a single function invocation. Whenever data must outlive the creating function or grow dynamically at runtime, programs turn to a **Heap allocator** managing an explicit address arena via free lists, placement strategies, and neighbor coalescing.

You need: Process Address Space: Text, Data, BSS, Heap, and Stack and Memory Alignment and Padding Against False Sharing.

## Free-List Placement: First-Fit vs. Best-Fit

Unlike a stack pointer subtraction, `malloc(requestedBytes)` searches a sorted table of free intervals `[offset, size]` to carve out an aligned chunk `allocatedSize = ceil(requestedBytes / alignmentBytes) * alignmentBytes`:

- **First-Fit:** Scans from lowest address upward and picks the **first** free chunk large enough (`size >= allocatedSize`). Search stops fast near the start of free space, though low-offset regions gradually splinter into tiny leftover slivers.
- **Best-Fit:** Inspects free blocks to pick the **tightest** hole (`min size >= allocatedSize`). This preserves large contiguous chunks elsewhere for massive later allocations, at the cost of either scanning longer or risking microscopic unusable fragments unless tiny leftovers coalesce later.

When the chosen free hole exceeds `allocatedSize`, the allocator splits off the front portion for the caller and retains the trailing remainder (`size - allocatedSize`) inside the free list.

## Internal vs. External Fragmentation and Bidirectional Coalescing

Two distinct forms of waste degrade heap efficiency:

- **Internal Fragmentation:** Padding each allocation up to `alignmentBytes` wastes `allocatedSize - requestedBytes` inside live blocks (`13` requested -> `16` aligned wastes `3` bytes).
- **External Fragmentation:** Even with `1,000` total free bytes remaining across isolated `32`-byte gaps separated by pinned live objects, a single `128`-byte `malloc` fails completely! Quantitatively: `externalFragmentationRatio = 1 - largestFreeBlock / freeBytes` (`0` when one contiguous hole holds all free space).

Whenever `free(blockId)` returns memory, the allocator must reinsert it sorted by `offset` and **coalesce in both directions**: merging with an adjacent left free neighbor *and* an adjacent right free neighbor if the freed chunk bridges two free gaps. Skipping bidirectional coalescing leaves contiguous free space permanently fractured!

## What breaks in production

Long-running C/C++, Rust FFI, or arena-backed services experience catastrophic Out-of-Memory (`OOM`) failures while process RSS shows gigabytes of ostensibly free memory—caused by alternating tiny long-lived objects pinning gaps between large transient allocations (**external fragmentation**) or custom slab allocators failing to coalesce adjacent freed chunks cleanly.

## Common mistakes

- Coalescing only with the preceding or following free block instead of checking both neighbors when freeing a block nestled between two free gaps.
- Measuring `usedBytes` solely by `requestedBytes` instead of `allocatedSize`, underreporting real heap capacity consumed by alignment rounding.
- Returning an error or corrupting free lists on `malloc` when a single chunk is too small instead of cleanly reporting `allocated: false`, or silently ignoring double-`free` calls.

## In practice

Inspect allocator fragmentation metrics (`active` vs. `resident` bytes in jemalloc/mimalloc telemetry), group allocations of identical lifetime together in regional arenas so entire chunks drop simultaneously without leaving pinned holes, and prefer power-of-two size classes (`jemalloc` slabs) over naive single global linked lists in multi-threaded servers.

## Check yourself

1. If a heap has two non-adjacent `64`-byte free holes separated by an `8`-byte pinned live allocation (`freeBytes = 128`, `largestFreeBlock = 64`), what is `externalFragmentationRatio`, and why does `malloc(96)` fail?
2. Why must `free(blockId)` inspect both the block immediately below `offset` and the block immediately above `offset + size`?
3. How do internal fragmentation and external fragmentation differ in where wasted bytes sit?
