# Blocking I/O and the C10K Thread-Per-Connection Wall

Early Unix network servers made concurrency look deceptively easy: call blocking `accept()`, spawn one OS kernel thread per client socket, and loop around blocking `read()` and `write()` calls until the client disconnects. At a few hundred users that architecture works smoothly, yet around **10,000 concurrent connections (the C10K problem)** the thread-per-connection model collides head-first with virtual memory limits, scheduler churn, and CPU cache thrashing.

You need: File Descriptors, Per-Process Tables, and ulimit Exhaustion and Stack Overflow and Recursion Depth Limits.

## Anatomy of a Blocking `read()`

When a thread calls blocking `read(fd, buf, n)` on a connected TCP socket whose kernel receive buffer is currently empty, the kernel does not burn CPU spinning in a loop:

1. **Wait queue registration:** The kernel places the calling thread onto the socket's receive wait queue and transitions its task state from `TASK_RUNNING` to `TASK_INTERRUPTIBLE`.
2. **Context switch off CPU:** The scheduler evicts the sleeping thread cleanly so other runnable work can occupy the core.
3. **NIC interrupt wakeup:** When a packet arrives later over TCP, the network driver copies bytes into the socket buffer (`sk_buff`) and marks the waiting thread runnable again (`TASK_RUNNING`), incurring another context switch when scheduled.

The socket itself stalls *only* one thread—not the CPU—so blocking I/O feels cheap until connection counts climb into the tens of thousands.

## Why Thread-Per-Connection Breaks at C10K

Holding `10,000` simultaneously idle HTTP keep-alive or WebSocket connections via `10,000` dedicated kernel threads imposes three compounding kernel costs:

- **Default thread stack footprint:** On x86-64 Linux (`glibc`), `pthread_create` reserves **8 MiB** of virtual address space per thread stack (JVM defaults to **1 MiB**). Even though demand paging maps physical RAM lazily as stack frames touch 4 KiB pages, **10,000 threads x ~64–256 KiB active pages** plus per-thread kernel stacks (`16 KiB` unswappable kernel memory each) and thread-local allocations easily locks **1–3 GiB** before processing a single business byte.
- **Scheduler runqueue and lock contention:** Whenever thousands of sockets receive bursts of packets together, waking thousands of threads triggers massive red-black tree churn inside CFS, thundering-herd contention on shared pools, and frequent cross-core migrations.
- **L1/L2 cache & TLB trashing:** Switching rapidly across 10,000 distinct thread contexts invalidates hot instruction caches, pollutes L1/L2 data lines with cold stack frames, and forces expensive microarchitectural refetches even when each socket only transfers tiny JSON heartbeats.

Note that **1 thread per request** stays viable *only* when upstream reverse proxies coalesce slow mobile clients cleanly so backend worker concurrency stays bounded (e.g., 200 worker threads behind Nginx or Envoy), rather than exposing OS threads directly to idle internet sockets!

## What breaks in production

Exposing a thread-per-connection server (such as unbuffered classic servlet workers or synchronous Python WSGI servers) directly to slow-loris clients or 50,000 mostly idle WebSocket connections exhausts physical memory with stack pages, stalls container probes with `pthread_create: Resource temporarily unavailable` (`EAGAIN` from `pids.max`), and pushes P99 latency upward even while CPU utilization sits below 30%.

## Common mistakes

- Assuming blocking `read()` wastes CPU cycles continuously rather than understanding that memory footprint, stack kernel allocations, and context-switch cache thrashing—not active spin—break thread-per-connection servers at C10K.
- Setting thread-pool maximums to arbitrary huge numbers (`maxThreads=10000`) instead of tuning reverse-proxy connection buffering or migrating I/O-bound workloads onto event-driven multiplexing or lightweight coroutines.
- Ignoring container `pids.max` and Linux `kernel.threads-max` quotas, causing sudden fork and thread creation outages far below host RAM limits.

## In practice

Keep OS worker thread counts near CPU core count (`N` or `2N` for mixed compute, or bounded pools behind buffering L7 proxies), move massive idle-socket fanout onto `epoll`/`kqueue` event loops or M:N green coroutines, and revisit Dan Kegel's classic [The C10K problem](https://github.com/torvalds/linux/blob/master/Documentation/networking/scaling.rst) alongside [Linux socket(7) reference](https://man7.org/linux/man-pages/man7/socket.7.html).

## Check yourself

1. Exactly what kernel transitions occur between calling blocking `read()` on an empty TCP socket and receiving bytes milliseconds later?
2. Which three resource bottlenecks stop a naive 10,000-thread server even if 9,900 of those sockets sit mostly idle?
3. When can a thread-per-request backend remain safe in production despite handling 50,000 external users?
