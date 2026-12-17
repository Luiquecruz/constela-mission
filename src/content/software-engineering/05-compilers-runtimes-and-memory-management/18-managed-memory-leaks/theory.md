# Managed Memory Leaks: Accidental Live Retention

Garbage collection eliminates dangling pointer crashes, yet cannot rescue services from **managed memory leaks**. Whenever live application code keeps a forgotten reference edge from a long-lived **GC Root** into short-lived request payloads, every GC cycle dutifully marks those dead objects alive—driving sawtooth heap bottoms steadily upward until containers die with Out-of-Memory (`OOMKilled`).

You need: Garbage Collection Roots and Reachability and Stop-the-World Pauses and P99 Tail Latency.

## Classic Retention Patterns Behind Managed Leaks

Notice the paradox: the collector isn't broken—it is obeying reachability strictly. Four recurring engineering patterns create unbounded live retention:

- **Unbounded In-Memory Caches and Maps:** Appending parsed tenant configs, metrics tags, or request memoization keys (`cache[userId] = payload`) without a bounded capacity or LRU/TTL eviction accumulates gigabytes monotonically across uptime.
- **Forgotten Event Listeners and Observer Subscriptions:** Subscribing per-request handler objects to a global singleton `EventEmitter` or pub-sub bus without unsubscribing on close pins every request's entire handler closure forever.
- **Shared Closure Context Captures:** In runtimes using shared lexical function scopes (like V8), returning a tiny persistent callback `getTimestamp()` defined next to a unused `hugeBuffer` inside the same outer function scope can pin `hugeBuffer` inside the shared closure context record!
- **Static Request/Async Context Pinning & Timer Leaks:** Storing request arrays in module globals, forgetting `clearInterval` timers, or leaving unresolved promises anchored to long-lived worker queues prevents entire subgraphs from ever becoming unreachable.

## Distinguishing Healthy Sawtooth Growth from Real Leaks

Because generational GCs allow Gen 0/Gen 1 garbage to accumulate briefly before collections reclaim it, raw instantaneous RSS always forms a jagged **sawtooth wave**. A **healthy** service returns down to the exact same post-GC baseline floor after every major collection. A **leaking** service exhibits a **positively sloped floor** after repeated major collections—climbing steadily toward container limits as retained Tenured bytes compound!

## What breaks in production

A real-time WebSocket notification hub attaches one `onDisconnect` closure per socket onto a static cluster broadcaster while forgetting cleanup on abnormal TCP drops: live resident heap climbs smoothly by only `4 MiB` per hour—evading staging smoke tests—before slamming every replica into simultaneous `OOMKilled` crashes 48 hours into production rollout!

## Common mistakes

- Diagnosing leaks from instantaneous pre-GC memory spikes instead of measuring **post-major-GC live baseline growth across multiple intervals**, mistaking healthy Gen 0 nursery churn for permanent retention.
- Using standard strong `Map`/`Dictionary` caches keyed by dynamic user or session objects without bounded LRU/TTL eviction or weak references.
- Subscribing anonymous callbacks and timers to long-lived singletons without deterministic teardown cleanup hooks (`AbortSignal`, `Dispose`, `removeListener`) along error and shutdown paths.

## In practice

Pair every long-lived cache with strict maximum cardinality (`LRU` + TTL), audit all `on(...)` event registrations for matching `off(...)` / `Dispose()` cleanup paths under error branches, prefer explicit `WeakMap` metadata registries keyed by ephemeral objects, and alert on **post-GC Tenured heap floor slope** rather than noisy raw Eden peaks.

## Check yourself

1. Why does a healthy server's live memory chart form a flat-bottomed sawtooth wave while a leaking server shows a rising post-GC floor?
2. Explain how two completely unrelated closures created in the same outer function can accidentally retain a huge temporary array long after that array is unused.
3. Why does using a `Map<RequestObject, Metadata>` leak indefinitely where `WeakMap<RequestObject, Metadata>` reclaims cleanly?
