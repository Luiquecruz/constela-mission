# JIT Tiered Compilation and Inline Caching

Compiling every function through a full optimizing compiler before running a single line would freeze process startup for seconds. Instead, modern V8, HotSpot, and CLR runtimes run cold code immediately in an interpreter or fast baseline tier while collecting **inline cache (IC) shape feedback**, promoting only genuinely hot functions into speculative native machine code.

You need: Execution Runtimes: V8, CPython, and the .NET CLR and Hash Collisions and Separate Chaining.

## Tiered Compilation Warm-Up

Every call target maintains an invocation counter (`hotness`) tracking execution frequency across three tiers:

1. **Interpreter (`interpreter`):** Starts executing immediately with zero compilation pause, recording operand types and object shapes.
2. **Baseline JIT (`baseline`):** Triggered once `hotness >= baselineThreshold`. Emits fast unoptimized native instructions directly from bytecode in microseconds, cutting dispatch loop overhead dramatically.
3. **Optimizing JIT (`optimized`):** Triggered once `hotness >= optimizeThreshold`. Speculates on observed runtime invariants—inlining tiny callees, unboxing numbers (`isNumericType`), and emitting compact guard checks.

If a future call enters an `'optimized'` function with an incompatible runtime type (`isNumericType` flips), the guard fails and triggers **deoptimization**: execution bails out back to `'interpreter'`, resets `hotness` to zero, pays a `deoptPenaltyNs`, and increments `deoptCount`.

## Monomorphic, Polymorphic, and Megamorphic Inline Caches

Dynamic property lookups (`obj.x`) avoid full hash lookups by caching hidden object shapes directly at the call site:

- **`uninitialized`:** Zero shapes seen so far.
- **`monomorphic` (`1` shape):** Fast single-pointer comparison against the cached hidden shape (`icHitPenaltyNs`).
- **`polymorphic` (`2 .. maxPolymorphicShapes`):** Small linear guard stub checking a handful of observed shapes (`polyPenaltyNs`).
- **`megamorphic` (`> maxPolymorphicShapes`):** Once observed distinct shapes exceed the inline limit, keeping polymorphic branches bloats instruction cache and slows every probe. The call site permanently degrades to **`megamorphic`**, falling back to a global hash stub (`megaPenaltyNs`) for all subsequent hits and misses.

Forgetting to degrade past `maxPolymorphicShapes` mismodels real JIT engines, where megamorphic call sites sacrifice inline speed permanently to cap stub code size.

## What breaks in production

Latency benchmarks measured immediately after container boot look wildly optimistic or pessimistic depending on warm-up state, while inconsistent factory functions returning slightly different property orders push critical middleware loops from `monomorphic` (`~1 ns`) into `megamorphic` global lookups (`~25+ ns`)—doubling CPU utilization across API routers under identical request throughput.

## Common mistakes

- Failing to transition a polymorphic inline cache to `megamorphic` permanently once `uniqueShapes` exceeds `maxPolymorphicShapes`, which distorts lookup latency models and pretends oversized inline stubs stay fast forever.
- Promoting straight to the optimizing JIT on every call without respecting `baselineThreshold` and `optimizeThreshold` warm-up counters across interpreter and baseline executions.
- Leaving `tier` at `'optimized'` after a speculative numeric type guard fails instead of dropping back to `'interpreter'` and resetting hotness counters cleanly during deoptimization bailouts.

## In practice

Pre-warm critical JIT endpoints with representative synthetic requests behind health-check probes before accepting live traffic, keep data-transfer objects monomorphic by initializing every field in constructors in consistent order, and monitor deoptimization counters when schema versions roll out.

## Check yourself

1. Why do modern JIT runtimes interpose a `baseline` tier between bytecode interpretation and full `optimized` compilation?
2. What distinguishes a `polymorphic` call site from a `megamorphic` call site in both lookup cost and cache behavior?
3. Why must speculative optimizing guards drop back to the interpreter when a previously integer-only parameter suddenly receives a string?
