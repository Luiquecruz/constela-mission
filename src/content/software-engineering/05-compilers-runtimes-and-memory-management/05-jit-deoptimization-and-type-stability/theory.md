# JIT Deoptimization and Type Stability

Optimizing JIT compilers earn massive speedups not by solving the halting problem statically, but by **speculating**: generating machine code specialized for the narrow subset of integer widths, object shapes, and loop bounds actually observed during profiling. Whenever live data breaks one of those optimistic assumptions, execution must abandon optimized assembly via **deoptimization**.

You need: JIT Tiered Compilation and Inline Caching.

## What Speculative Machine Code Actually Emits

Without type profiling, adding `a + b` in a dynamic runtime requires checking type tags, resolving prototype properties, handling string concatenation, checking integer overflow into 64-bit IEEE floats, and boxing results onto the heap. Once profiling sees only small signed integers entering `add(a, b)`, the optimizing JIT compiles a straight-line fast path:

- Emits a lightweight **type guard** (`test tag == int; jnz deopt_stub`) costing one predictable CPU cycle.
- Unboxes `a` and `b` directly into CPU general-purpose registers (`ADD eax, ebx`).
- Eliminates heap allocations, hash lookups, and unused catch-path branches through dead-code elimination.

As long as the branch predictor predicts every guard taken, dynamic code rivals compiled C++ speed.

## Deoptimization Loops and Hidden Shape Drift

When unexpected runtime data hits a guard—say `b` arrives as `"42"`, `undefined`, a heap float, or an object missing property `z`—hardware jumps straight to an **unrolled bailout frame reconstruction** (on-stack replacement exit). The runtime unwinds register state back into interpreter bytecode stack slots and continues safely without crashing, yet pays a heavy tax:

- Discarding optimized code blocks and translating native register values back into boxed bytecode stack frames stalls execution for microseconds.
- Re-collecting fresh type feedback resets `hotness` counters and delays re-optimization.
- **Optimization/deoptimization thrashing:** If alternating requests pass `number` then `null` recursively through a helper, the JIT compiles, deopts, re-learns, re-compiles, and deopts repeatedly until a bailout cap marks the function **permanently unoptimizable** (`never optimize`).

Common causes of instability include mutating property types (`id = 1` then `id = "1"`), mixing arrays (`[1, 2]` vs. sparse `[1, , 3]` or `[1, "x"]`), adding optional fields in arbitrary `if` branches (`delete obj.field`), and leaking out-of-bounds array reads (`arr[len]` returning `undefined`).

## What breaks in production

A pricing aggregator microservice cruises at `0.8 ms` P99 latency after warm-up until a partner sends an empty string `""` or `null` instead of numeric cents inside one rare promotional tier. That single unusual payload trips an integer type guard in the inner summation loop—deoptimizing the hot function globally, crashing throughput by 8× while CPU saturates on interpreted bytecode paths across every subsequent request.

## Common mistakes

- Mutating object schemas dynamically (`delete obj.prop` or assigning properties in varying conditional orders) inside hot loops, destroying monomorphic shape stability.
- Passing mixed types (`number | string | null`) into shared helper functions instead of normalizing inputs cleanly at system boundaries before hot computation runs.
- Creating holey sparse arrays (`new Array(n)` left uninitialized or deleting elements with `delete arr[i]`) that degrade dense native elements into slow dictionary backing stores.

## In practice

Validate and coerce untrusted JSON and boundary inputs once at request edges into uniform typed structures, construct objects through factories or classes that initialize every field in identical order (using explicit `null` or `0` placeholders rather than omitting properties), keep arrays dense (`push` or pre-filled typed arrays), and profile deopt flags locally when tuning hot kernels.

## Check yourself

1. Why is emitting a fast-path `test + jump` guard followed by unboxed register `ADD` vastly faster than emitting full dynamic dispatch code inline?
2. What work must the runtime perform during a **deoptimization bailout** so execution continues safely inside the interpreter?
3. How does calling `delete obj.discount` conditionally on a DTO harm surrounding loops that consume arrays of those DTOs?
