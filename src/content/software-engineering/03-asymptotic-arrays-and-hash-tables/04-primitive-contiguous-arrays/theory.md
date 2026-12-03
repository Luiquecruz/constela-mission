# Primitive Contiguous Arrays in Hardware

A contiguous array is not merely an abstract indexed list—it is a single uninterrupted span of virtual addresses mapped directly onto physical memory hardware. That layout gives every element a deterministic address formula and aligns perfectly with CPU prefetchers, cache lines, and vector execution units.

You need: Spatial Locality and Contiguous Memory and Amortized Analysis of Dynamic Arrays.

## Base-Plus-Offset Indexing in One Instruction

When an array stores fixed-size elements of `elementSize` bytes starting at `baseAddress`, locating element `i` requires zero pointer traversal:

`address(i) = baseAddress + i * elementSize`

On x86-64 and Arm64 processors, load instructions encode scaled indexed addressing directly (`[base + index * 8]`), computing the byte address inside the address-generation unit with virtually zero extra cycles. Accessing index `0` or index `999,999` takes identical work—true $O(1)$ hardware random access.

## Unboxed Primitives vs. Boxed Reference Arrays

High-level runtimes distinguish sharply between **packed primitive buffers** (such as typed byte arrays, unboxed integer slices, or C# `int[]` / `Span<T>`) and **arrays of heap pointers** (generic lists storing boxed objects or heterogeneous values):

- **Unboxed contiguous arrays** store raw 32-bit or 64-bit numbers back-to-back. Sixteen 4-byte integers pack into a single 64-byte cache line, hardware stream prefetchers lock onto the unit stride across cache boundaries within a single page, and compilers auto-vectorize tight arithmetic loops into SIMD instructions processing 4 to 16 elements per cycle.
- **Boxed reference arrays** store only 8-byte pointers contiguously while scattering the actual object payloads across the heap. Every loop iteration must chase a pointer out to a separate heap block, losing vectorization and inflating cache misses.

## What breaks in production

Telemetry aggregators and feature-scoring engines built in managed runtimes frequently allocate dynamic arrays containing mixed types (`null`, floats, nested objects) or boxed numeric wrappers. That single design choice forces the runtime to fall back from unboxed packed storage to heap pointer arrays. Under production batch loads, CPU cores stall waiting on scattered DRAM loads and miss SIMD optimizations, cutting numeric throughput by 5× to 20× without changing a single line of Big O complexity.

## Common mistakes

- Assuming generic object arrays deliver the same cache density and hardware prefetch throughput as typed unboxed numeric slices without inspecting runtime boxing behavior.
- Mixing sentinel types (`undefined`, strings, or sparse holes) into hot numeric arrays, forcing JIT engines to deoptimize packed element storage into pointer arrays.
- Neglecting integer overflow bounds on index arithmetic when calculating manual offsets inside flat byte buffers.

## In practice

Use fixed-type contiguous buffers (`TypedArray`, flat numeric slices, `Span<T>`, or packed structs) for numeric, vector, or byte-protocol hot paths. Keep element types homogeneous and dense so the runtime preserves unboxed layouts, enables bounds-check hoisting, and feeds cache lines linearly into vector registers.

## Check yourself

1. Why does computing `baseAddress + index * elementSize` allow true constant-time access regardless of index magnitude?
2. How does boxing numeric values inside a contiguous pointer array break both SIMD vectorization and spatial locality?
3. Why can assigning `null` or a string into one slot of a hot numeric array hurt performance across the entire array?
