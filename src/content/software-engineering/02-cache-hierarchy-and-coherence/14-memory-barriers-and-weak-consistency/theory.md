# Memory Barriers and Weak Hardware Consistency

Even when a multicore CPU maintains strict cache coherence (MESI), individual cores do not wait synchronously for slow store invalidations or pipeline retirements. Hardware buffers allow memory operations from one core to appear out of order to another core unless explicit **memory barriers** enforce visibility boundaries.

You need: Out-of-Order and Speculative Execution and Multicore Cache Coherence: The MESI Protocol.

## Store Buffers, Invalidation Queues, and Hardware Reordering

Cache coherence guarantees that all cores eventually see a consistent order of writes to **one single cache line**, not that writes to **different** addresses become visible across cores in program order. Two microarchitectural structures create cross-core reordering:

- **Store buffers:** When Core 0 writes `data = 42` and misses in L1d, rather than stalling waiting for coherence invalidations, it pushes the write into a local store buffer and moves immediately to `ready = 1`. If `ready` happens to already sit in Core 0's cache in `Modified` or `Exclusive` state, `ready = 1` becomes globally visible *before* `data = 42` drains from the store buffer.
- **Invalidation queues:** Core 1 may acknowledge an incoming invalidation message into an invalidation queue before actually flushing its stale local copy of `data`, letting Core 1 read `ready == 1` and then read stale `data == 0`.

## Strong vs. Weak Memory Models

CPU architectures differ sharply in how much reordering they permit:

- **x86-64 (TSO — Total Store Order):** Preserves Load-Load, Load-Store, and Store-Store ordering across cores, permitting only **Store-Load** reordering (a later load reading ahead of an older store sitting in the store buffer).
- **Arm64 (AArch64) and RISC-V (Weak Ordering):** Permit almost any reordering of independent loads and stores across cores—including Load-Load and Store-Store—unless constrained by explicit barriers or acquire/release instructions.

In addition, **compilers** freely reorder loads and stores across lines when no data dependency appears on a single thread. Correct concurrent code requires both compiler ordering constraints and hardware barriers, expressed in high-level runtimes via atomic **Acquire / Release** or **Sequentially Consistent (`seq_cst`)** memory orders rather than ad-hoc volatile flags.

## What breaks in production

Lock-free queues, ring buffers, and custom double-checked singletons written with plain non-atomic flags frequently run cleanly for years on x86-64 servers because TSO masks missing Store-Store and Load-Load barriers. When a team migrates that exact codebase to Arm64 cloud instances to cut compute costs, consumer threads sporadically read `ready == 1` alongside uninitialized zeroed payloads—producing rare, non-deterministic data corruption under high traffic.

## Common mistakes

- Assuming cache coherence protocols like MESI automatically guarantee cross-variable sequential consistency across cores without inserting explicit memory barriers or atomic orderings.
- Treating `volatile` keywords or plain non-atomic reads and writes as cross-thread synchronization primitives on weakly ordered Arm64 or RISC-V processors.
- Relying on x86-64 test runs to validate custom lock-free code without verifying correctness under weak memory models or pairing formal acquire/release atomics.

## In practice

Use high-level mutexes or channels by default. Whenever writing lock-free publication patterns (write payload, set flag), pair a **Release** store on the producer flag with an **Acquire** load on the consumer flag—never raw unsynchronized reads and writes—so both the compiler and hardware emit the exact barriers required by the target ISA.

## Check yourself

1. How can a store buffer cause `ready = 1` to become visible on Core 1 before `data = 42` even if `data = 42` appeared earlier in source code?
2. Why does missing a Store-Store or Load-Load barrier often stay invisible on x86-64 yet corrupt state on Arm64?
3. How do Release and Acquire memory orders prevent publication reordering across both compiler and CPU?
