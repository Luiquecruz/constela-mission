# Event-Driven Architectures: Reactor vs. Proactor

With `epoll` and `kqueue` delivering ready socket events in $O(K)$, backend runtimes face an architectural choice in how application code consumes kernel notifications. Nearly every modern server engine follows one of two asynchronous event patterns: the **Reactor** pattern (**readiness notification**, used by Node.js/libuv on Linux, Nginx, Netty, and Tokio) or the **Proactor** pattern (**completion notification**, used by Windows IOCP and Linux `io_uring`).

You need: High-Scale Multiplexing: epoll and kqueue Mechanics.

## The Reactor Pattern: Readiness Notification

In a **Reactor**, the demultiplexer notifies user space when a file descriptor *can begin* an I/O call without blocking—meaning **user space still performs the actual `read()` or `write()` syscall itself**:

```
Reactor: "FD 42 is ready to read now" ──▶ Handler calls read(42, buf) ──▶ Parse bytes
```

1. Application handlers register interest (`EPOLLIN` / `EPOLLOUT`) on an `EventDemultiplexer` (`epoll` / `kqueue`).
2. `eventLoop()` blocks inside `epoll_wait()`.
3. When `fd 42` arrives, the Reactor dispatches `handleRead(42)` **synchronously on the event loop thread**, which invokes non-blocking `read(42, userBuf)`.
4. Wait-free socket I/O fits Reactor architecture cleanly, whereas **regular disk file I/O** (`fs.read`) does *not* support `epoll` readiness—forcing `libuv` and Java NIO Reactors to offload disk operations to a bounded **background thread pool**!

## The Proactor Pattern: Completion Notification

In a **Proactor**, the application submits an asynchronous operation *along with its memory buffer* to the kernel up front and asks the kernel to perform the transfer directly and raise an event only once the I/O **has finished completely**:

```
Proactor: Submit asyncRead(fd 42, userBuf, n) ──▶ Kernel DMA + copy ──▶ Completion Queue Event (CQE: +n bytes)
```

- **Windows IOCP (I/O Completion Ports):** Both sockets and NTFS disk handles post finished Overlapped completions to a kernel queue drained by worker threads cleanly.
- **Linux `io_uring`:** Replaces per-operation syscalls with two lockless **ring buffers** shared across user/kernel space—a **Submission Queue (SQ)** and a **Completion Queue (CQ)**. Submitting 64 disk reads and 32 network writes can require **zero** individual syscalls when registered with `SQPOLL`, working uniformly for both network sockets and regular disk files (eliminating thread-pool disk emulation)!

## What breaks in production

Mixing blocking disk calls, synchronous DNS (`getaddrinfo`), or CPU-heavy JSON parsing directly inside a single-threaded Reactor event loop freezes every active network socket behind one slow handler—while misconfiguring `libuv`'s default 4-thread background disk/DNS pool causes cascading latency spikes under heavy encrypted TLS file reads or uncached hostname lookups despite negligible CPU utilization.

## Common mistakes

- Assuming Node.js or `epoll`-based Reactors run local disk file I/O asynchronously in the kernel rather than offloading blocking `pread()` syscalls onto a small internal thread pool.
- Confusing Reactor (`ready to read`, user performs `read()`) with Proactor (`kernel already transferred bytes into buffer`, user receives completion event).
- Registering unbounded `io_uring` buffers or unthrottled Proactor submissions without backpressure limits, pinning excessive locked DMA RAM (`RLIMIT_MEMLOCK`) or crashing OOM under slow clients.

## In practice

Keep Reactors (`libuv`, Netty, Tokio) strictly free of blocking CPU/filesystem syscalls inside event callbacks, size internal blocking thread pools (`UV_THREADPOOL_SIZE`) carefully when workloads rely on filesystem/crypto/DNS calls, and consult [libuv design overview](https://github.com/libuv/libuv/blob/v1.x/docs/src/design.rst) plus [Linux io_uring architecture](https://docs.kernel.org/userspace-api/io_uring.html) when designing high-throughput disk + network engines.

## Check yourself

1. At the exact moment an event-loop callback wakes up, has the kernel already copied payload bytes into user memory under **Reactor** vs. under **Proactor**?
2. Why does `libuv` (`Node.js`) need a background thread pool (`UV_THREADPOOL_SIZE`) for `fs.readFile` and `dns.lookup` on Linux even though `epoll` runs socket I/O cleanly?
3. How does Linux `io_uring` reduce Ring 3 <-> Ring 0 transition overhead compared to classic `epoll_wait()` + `read()` loops?
