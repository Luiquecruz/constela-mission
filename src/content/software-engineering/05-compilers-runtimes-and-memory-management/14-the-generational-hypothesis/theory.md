# The Generational Hypothesis: Infant Mortality in Heaps

Full-heap Mark-and-Sweep solves cycles completely, yet carries an unacceptable scaling flaw: if a backend keeps `4 GiB` of live configuration caches, search indexes, and connection pools in memory while allocating temporary JSON strings on every HTTP request, scanning all `4 GiB` repeatedly just to free `10 MiB` of dead request temporaries wastes 99% of GC pause CPU on live objects! The **weak generational hypothesis** turns that distribution upside down.

You need: Tracing Garbage Collection: Mark and Sweep.

## Why Most Objects Die Young

Empirical runtime measurements across decades of server workloads consistently establish one skewed bimodal distribution—**high infant mortality**:

- **Over 80%–95% of newly allocated objects become unreachable before surviving even a few milliseconds** (request DTOs, parsed headers, iterator wrappers, closure scopes, temporary arrays).
- Conversely, objects that survive several collections (config tables, regex automata, routing caches, long-lived worker pools) tend to stay alive for minutes or hours.

Instead of mixing ephemeral per-request objects together with multi-gigabyte long-lived caches inside one monolithic heap, generational collectors split memory by **object age** so frequent small collections focus strictly on the tiny **young nursery (Eden)**!

## Cost Scales With Survivors, Not Dead Garbage

Allocating inside a contiguous nursery happens via O(1) **bump-pointer allocation** (merely adding `size` to an allocation cursor—virtually matching thread-stack speed!). Even better, when a copying minor GC runs on a `16 MiB` nursery where `95%` of allocations are already dead:

- The collector visits **only the `5%` surviving objects** (~800 KiB), evacuating them cleanly into a survivor buffer or older generation and resetting the nursery bump pointer back to `offset = 0` in one instruction!
- The `95%` dead objects aren't even touched or swept individually—so higher dead garbage ratio actually makes copying nursery collection *faster* per reclaimed megabyte!

However, scanning only the young nursery introduces a subtle cross-generation boundary problem: what if an **old tenured object** holds a pointer directly to a **young nursery object** when zero stack roots currently point to that young object? Skipping the tenured heap completely without recording cross-generation pointers would delete a live young object! **Write barriers** and **remembered sets** close that exact gap.

## What breaks in production

Sizing the young generation nursery way too small causes short-lived per-request buffers spanning slower downstream database queries (`50 ms`–`200 ms`) to outlive nursery rotations and suffer **premature promotion** into the Old/Tenured generation—turning cheap millisecond minor pauses into sluggish multi-hundred-millisecond full-heap major collections (**mid-life crisis**).

## Common mistakes

- Sizing nursery capacity too narrowly for medium-lived request handlers, prematurely promoting request garbage into the slow Tenured heap.
- Assuming object allocation speed alone governs GC overhead while ignoring **allocation rate × survivor lifetime** across async I/O boundaries.
- Turning off generational separation or keeping millions of mutable temporary arrays referenced inside tenured caches, forcing minor collectors to trace excessive cross-generation pointers.

## In practice

Profile survivor rates and allocation rates (`MB/sec`) alongside request duration (`P99`): ensure your nursery budget comfortably holds multiple milliseconds of active concurrent request frames so short-lived response DTOs die inside Gen 0 without spilling into Gen 2 Tenured pauses.

## Check yourself

1. Why does a copying nursery collector scale linearly with **surviving** object volume rather than **dead** garbage volume?
2. What is **premature promotion (mid-life crisis)** when a service holds request objects alive across a slow network call?
3. Why can't a minor collector ignore old-generation references pointing into the young nursery?
