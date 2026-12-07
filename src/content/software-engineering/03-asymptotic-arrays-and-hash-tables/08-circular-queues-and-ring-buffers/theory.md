# Circular Queues and Ring Buffers

A standard FIFO queue implemented by calling `array.shift()` removes index `0` and copies every remaining element one slot left—turning each dequeue into an $\Theta(N)$ linear scan. Replacing head-shifting with a **circular queue** (**ring buffer**) preserves contiguous SRAM layout while guaranteeing $O(1)$ enqueue and dequeue without dynamic allocations.

You need: Primitive Contiguous Arrays in Hardware.

## Wrap-Around Cursors in Fixed Contiguous Storage

A ring buffer allocates a fixed backing array of `capacity` slots once at startup and tracks three integers: `head` (the oldest unread slot), `tail` (the next write slot), and `size` (occupied entries). Both cursors wrap smoothly around the physical array end using modular arithmetic:

- **Enqueue when not full:** Write into `buffer[tail]`, update `tail = (tail + 1) % capacity`, and increment `size`.
- **Dequeue when non-empty:** Read `buffer[head]`, advance `head = (head + 1) % capacity`, and decrement `size`.

Keeping an explicit `size` counter (rather than relying on `head === tail` alone) avoids wasting a sentinel slot to distinguish empty (`size === 0`) from full (`size === capacity`). Even after millions of enqueues and dequeues, memory usage never expands and zero heap objects are churned.

## Bounded Overflow Policies: Reject vs. Overwrite

Every real-world bounded queue must define what happens when producers outrun consumers:

- **`reject` (Tail Drop):** Keep existing queued items intact, reject the incoming element (`return false`), and increment `droppedCount`. Packet schedulers and HTTP request queues use rejection to signal backpressure upstream.
- **`overwrite` (Drop Oldest):** Overwrite the oldest element at `tail` (which coincides with `head` when full), advance **both** `tail` and `head` forward mod `capacity`, increment `droppedCount`, and keep `size` at `capacity`. Telemetry flight recorders and metric ring buffers use overwrite so dashboards always reflect the most recent window.

## What breaks in production

Worker pools, metric agents, and event-stream shippers built around unbounded arrays eventually exhaust container RAM during downstream brownouts, triggering OOM kills instead of graceful degradation. Conversely, naive fixed queues using `array.shift()` freeze CPU cores in $\Theta(N^2)$ memory copying once a backlog reaches tens of thousands of queued tasks, turning minor latency glitches into full cluster lockups.

## Common mistakes

- Advancing `tail` when overwriting a full buffer without also advancing `head` to the new oldest item, returning corrupted out-of-order elements on subsequent dequeues.
- Trying to infer empty vs. full states strictly from `head === tail` without keeping an explicit `size` count or sentinel gap slot.
- Calling `shift()` on a plain dynamic array to implement FIFO queues, silently degrading throughput to $O(N)$ per dequeue.

## In practice

Use bounded ring buffers with preallocated contiguous backing arrays for producer-consumer pipes, rate-limited logs, and rolling latency windows. Match the overflow policy explicitly to the domain: `reject` when upstream callers must retry or back off, and `overwrite` when preserving the newest N events matters most.

## Check yourself

1. Why does storing an explicit `size` alongside `head` and `tail` let a ring buffer utilize all `capacity` slots cleanly?
2. Under the `overwrite` policy when `size === capacity`, why must `enqueue` advance both `head` and `tail`?
3. What asymptotic bug occurs if a server implements a 50,000-element queue with dynamic-array head shifting?
