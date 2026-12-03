# High-Scale Multiplexing: epoll and kqueue Mechanics

Linux `epoll` and BSD/macOS `kqueue` broke the C10K wall by abandoning stateless per-call scans altogether. Instead of forcing user space to copy and traverse tens of thousands of socket descriptors on every loop iteration like `poll()`, `epoll` maintains a persistent **interest set** inside the kernel and pushes ready descriptors onto an internal **ready list (`rdllist`)** via hardware interrupt callbacks—turning event waiting from $O(N_{\text{total}})$ into $O(K_{\text{ready}})$.

You need: Non-Blocking I/O, EAGAIN, select, and poll.

## Kernel Architecture: Red-Black Tree + Ready List

Calling `epoll_create1()` allocates an `eventpoll` kernel instance backed by two cooperating data structures:

```
  User Space                         Kernel (struct eventpoll)
  epoll_ctl(ADD fd) ───────────────▶ Red-Black Tree (O(log N) interest set)
                                           │
                     NIC packet arrives ───┘ callback inserts epitem
                                           ▼
  epoll_wait(events, maxevents) ◀─── Ready List (rdllist, O(K) pops)
```

1. **Registration via `epoll_ctl()`:** Adding, modifying, or removing a monitored FD happens **once** when a connection opens or closes, stored in a red-black tree (`O(log N)`) attached cleanly with socket wait-queue callbacks.
2. **Interrupt-driven readiness:** When a TCP segment arrives on socket `fd 418`, the kernel callback drops `fd 418` straight into `rdllist`. Inactive sockets among 100,000 idle connections touch **zero** memory during `epoll_wait()`.
3. **Waiting via `epoll_wait(maxevents)`:** `epoll_wait()` pops up to `maxevents` items from `rdllist` into user space in $O(K)$ work regardless of how large $N$ grows. (FreeBSD/macOS `kqueue` applies the exact same stateful registration model via `kevent()` changelists and eventlists.)

## Level-Triggered (LT) vs. Edge-Triggered (ET) Semantics

Every registered descriptor supports two distinct notification modes:

- **Level-Triggered (default):** Reports `fd` on *every* `epoll_wait()` call as long as unread bytes remain in its kernel receive buffer (`unreadBytes > 0`). If your application reads 1 KiB of a 4 KiB buffer, the next `epoll_wait()` immediately reminds you that 3 KiB still await reading.
- **Edge-Triggered (`EPOLLET`):** Disarms immediately upon reporting the readiness transition (`rdllist` edge). `epoll_wait()` fires **only once per new state arrival** (`pushData`)—even if your handler only read part of the receive buffer! Unless user space loops `read()` greedily until hitting `EAGAIN` (completely draining `unreadBytes`), the remaining buffered bytes sit **silently stalled forever** until a brand-new packet arrives.
- **Spurious or Multi-FD Thundering Herd (`EPOLLEXCLUSIVE` / `EPOLLONESHOT`):** When multiple worker threads call `epoll_wait` on shared sockets, `EPOLLONESHOT` automatically disables further notifications after one delivery until explicitly re-armed via `epoll_ctl(MOD)`.

## What breaks in production

Switching a custom TCP server or proxy onto `EPOLLET` for fewer syscalls—while keeping naive fixed-buffer `read(fd, 4096)` handlers that only call `read()` once per wakeup—leaves multi-packet TLS handshakes or HTTP headers half-buffered in kernel memory, hanging clients indefinitely until TCP timeouts fire while CPU looks idle!

## Common mistakes

- Performing a single `read()` per `EPOLLET` event notification instead of looping until `EAGAIN` drains every pending byte from the socket buffer.
- Capping `epoll_wait(maxevents)` too tightly without fair rotation or budget control, starving lower-priority sockets when high-FD burst events dominate.
- Calling `epoll_ctl(ADD)` on regular local disk files—Linux `epoll` rejects `EPERM` because page-cache files are always considered immediately ready rather than packet/pipe event sources.

## In practice

Use `Level-Triggered` mode by default unless profiling confirms high wakeup overhead from partial drains, always pair `EPOLLET` with non-blocking drain-until-`EAGAIN` loops, watch out for the classic edge-triggered caveats in the [Linux epoll(7) manual](https://man7.org/linux/man-pages/man7/epoll.7.html), and review BSD/macOS parity in [FreeBSD kqueue documentation](https://github.com/freebsd/freebsd-src/blob/main/sys/kern/kern_event.c).

## Check yourself

1. Which two kernel structures allow `epoll_wait()` to run in $O(K_{\text{ready}})$ work instead of scanning all $N$ open sockets?
2. Under `EPOLLET`, why does reading `1024` bytes out of `4096` buffered bytes hang the connection on the subsequent `epoll_wait()`?
3. Why does Linux `epoll_ctl()` reject regular disk files with `EPERM`?
