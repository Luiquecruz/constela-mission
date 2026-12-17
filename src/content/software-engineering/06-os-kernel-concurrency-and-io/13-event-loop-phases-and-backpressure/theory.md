# Event Loop Phases, Microtask Starvation, and Backpressure

Even with `epoll` returning active sockets in microseconds, an application-level event loop (`libuv` in Node.js, `asyncio` in Python, `SynchronizationContext` in .NET) relies on structured phase scheduling and flow control to remain fair. Without strict microtask budgeting and stream hysteresis (**backpressure**), fast recursive callbacks or high-speed upstream producers can starve pending I/O or exhaust heap memory inside minutes.

You need: Event-Driven Architectures: Reactor vs. Proactor and Circular Queues and Ring Buffers.

## Macrotask Phases vs. the Microtask Queue

Every tick of a Node.js/`libuv`-style event loop progresses through ordered macrotask queues separated by **microtask checkpoints** (`Promise.then`, `queueMicrotask`, `process.nextTick`):

```
 ┌──────────────┐
 │ 1. timers    │ (dueTick <= currentTick)
 └──────┬───────┘
        ▼   ── drain microtask queue ──
 ┌──────────────┐
 │ 2. io poll   │ (ready socket reads/writes)
 └──────┬───────┘
        ▼   ── drain microtask queue ──
 ┌──────────────┐
 │ 3. check     │ (setImmediate / post-I/O)
 └──────┬───────┘
        ▼   ── drain microtask queue ──
 ┌──────────────┐
 │ 4. close     │ (socket.destroy / cleanup)
 └──────────────┘
```

- **Phase starvation risk (`while (true)` microtasks):** Unlike timers or I/O callbacks—which enqueue onto the *next* phase or next loop tick—a microtask that schedules another microtask gets executed **before advancing to the next I/O poll phase**. Without an explicit per-turn cap or yield boundary, recursive Promise chains lock up socket reads, heartbeats, and `timers` indefinitely (**microtask starvation**).
- **Phase determinism:** Timers execute once their deadline arrives (`dueTick <= currentTick`), I/O completions flush buffered reads/writes, `check` callbacks fire right after I/O poll, and `close` handlers safely release sockets and descriptors last.

## High-Water Marks, Low-Water Marks, and Hysteresis

When an upstream producer (reading from fast NVMe disk) pumps data into a downstream consumer (writing over slow mobile 4G TCP), unbounded internal buffers inevitably cause OOM crashes. Streams solve this using **backpressure with two-threshold hysteresis**:

- **High-water mark (`highWaterMark`):** The byte threshold (`bufferedBytes >= highWaterMark`) at which `write()` signals `applyBackpressure = true`, instructing upstream producers to `pause()` reading.
- **Low-water mark (`lowWaterMark < highWaterMark`):** If backpressure turned off the instant `bufferedBytes` fell 1 byte below `highWaterMark`, producers would flap rapidly (`pause -> resume -> pause` every single packet!). Keeping `backpressureActive = true` until downstream drains down to **`bufferedBytes <= lowWaterMark`** provides clean hysteresis that batches downstream flushes efficiently.

## What breaks in production

Ignoring `stream.write() === false` backpressure signals when proxying large S3 exports or video chunks over slow client sockets queues gigabytes inside Node.js V8 ArrayBuffers (`External Memory`), triggering abrupt pod OOMKills—while runaway microtask loops resolving synchronous cached Promises inside hot HTTP handlers freeze `epoll` readiness checks across all other tenant connections.

## Common mistakes

- Checking only whether a stream buffer is non-zero instead of applying a high/low-water hysteresis band, causing rapid producer pause/resume oscillation on every network frame.
- Using a single unbounded FIFO for timers, I/O, and microtasks, losing phase priority guarantees (`timers -> io -> check -> close`) and letting `Promise.then` chains skip health timers forever.
- Assuming `writeStream()` discards excess chunks instead of buffering already-accepted payloads and returning a backpressure signal for the caller to stop reading further.

## In practice

Always honor `Readable.pipe()` or async iterators (`for await (const chunk of stream)`) rather than manual `on('data')` loops without `pause()`/`resume()`, budget cooperative yielding on recursive async chains (`setImmediate` in Node or `await asyncio.sleep(0)` in Python), and inspect the exact libuv phase contract in the [Node.js Event Loop guide](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick) and [Node.js Stream Backpressure guide](https://nodejs.org/en/learn/modules/backpressuring-in-streams).

## Check yourself

1. Why does an unbounded microtask queue delay pending `epoll` I/O callbacks even when sockets have unread bytes waiting?
2. How does separating `lowWaterMark < highWaterMark` stop rapid `pause`/`resume` flapping on a busy output buffer?
3. Why must `close` handlers run cleanly at the end of a tick after `io` and `check` phases?
