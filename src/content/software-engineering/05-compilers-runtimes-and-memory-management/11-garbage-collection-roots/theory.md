# Garbage Collection Roots and Reachability

Manual `malloc` and `free` put memory safety entirely on programmers: freeing one cycle early produces dangling **use-after-free** corruption, while missing one exit branch leaks memory indefinitely. Automatic **Garbage Collection (GC)** shifts reclamation from syntactic guesses to a precise mathematical invariant: **graph reachability from active roots**.

You need: Call Stack Frames, Frame Pointers, and Stack Pointers and Heap Allocators, Free Lists, and Fragmentation.

## What Counts as a GC Root

At any pause point (safepoint), a garbage collector cannot ask which objects the programmer *hopes* to use again—it computes which heap objects remain **syntactically reachable** through directed references starting from trusted entry points called **GC Roots**:

- **CPU Registers and Active Stack Frames:** Local variables, function arguments, and temporary evaluation expressions currently sitting inside every live thread's call stack frames.
- **Static and Global Variables:** Module singletons, static dictionaries, class-level caches, and runtime metadata tables registered for process duration.
- **Runtime Handle Tables and Native FFI Pins:** Pinned buffers shared temporarily across native C/OS I/O syscalls (`GCHandle`, JNI global refs, Node `Persistent` handles) so collectors never move or sweep memory currently held by kernel DMA or native drivers.

Objects not connected by any directed reference path starting from this root set are provably **unreachable**—the running program holds zero pointers capable of naming them again!

## Syntactic Liveness vs. Semantic Liveness

Reachability prevents dangling pointers completely, yet introduces a critical operational nuance:

- **Reachable Means Retained:** Even if application code will never read `sessionCache["expired_user"]` ever again, holding that reference inside a live global `Map` keeps `user` and its entire child object graph **100% reachable** from roots. The garbage collector MUST keep every byte of it alive!
- **Disconnected Cycles vs. Rooted Objects:** Two objects pointing tightly to each other (`a <-> b`) remain dead garbage the instant the stack frame drops its last pointer into that island, whereas a tiny orphaned observer registered on a global event bus remains alive forever.

Accurate JIT **stack maps** emit bitmaps at every safepoint telling the collector exactly which stack slots hold object pointers versus plain raw integers, preventing accidental misinterpretation of integer constants (`0x7f80...`) as phantom heap pointers (**conservative vs. precise GC**).

## What breaks in production

Services leak multi-gigabyte heaps silently when developers assume the garbage collector cleans up unused objects automatically—while leaving dead user handlers subscribed to global event emitters, storing unbounded request telemetry keys inside static dictionaries, or forgetting to dispose native FFI handle pins that keep massive buffers rooted indefinitely.

## Common mistakes

- Confusing **semantic usefulness** with **graph reachability**, expecting a collector to reclaim stale entries still referenced inside global caches or forgotten closure captures.
- Failing to null out or remove closed callbacks from long-lived event buses or timer registries, keeping entire request contexts rooted from static globals.
- Confusing stack-variable scoping across JIT optimizations where a compiler shortens an unused local reference earlier than source braces imply (or vice versa under debug builds).

## In practice

Treat GC roots as the true lifecycle boundary of managed objects: avoid storing request-scoped objects in static collections without bounded eviction (`LRU` or TTL cleanup), prefer weak references (`WeakMap`/`WeakRef`) for secondary caches keyed by entity lifecycle, and unsubscribe listeners deterministically when components shut down.

## Check yourself

1. Name three distinct sources of **GC Roots** inspected before tracing the managed heap.
2. Why does a circular chain `A -> B -> A` still become dead garbage if no root points to either `A` or `B`?
3. What is the difference between **precise GC stack maps** and conservative pointer scanning?
