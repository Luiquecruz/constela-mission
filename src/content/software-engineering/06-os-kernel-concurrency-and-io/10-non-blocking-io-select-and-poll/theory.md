# Non-Blocking I/O, EAGAIN, select, and poll

To escape the C10K thread-per-connection wall, one thread must monitor **thousands of sockets simultaneously** without ever stalling indefinitely inside a single empty `read()`. Unix achieves this in two layers: first flipping sockets into **non-blocking mode (`O_NONBLOCK`)** so empty operations fail instantaneously, and second asking the kernel which descriptors are actually ready via **I/O multiplexing** (`select` and `poll`).

You need: Blocking I/O and the C10K Thread-Per-Connection Wall.

## Non-Blocking Semantics and `EAGAIN` / `EWOULDBLOCK`

Opening or modifying a file descriptor with `O_NONBLOCK` transforms I/O behavior immediately:

- **`read()` with zero buffered bytes:** Instead of putting the calling thread to sleep, the kernel returns `-1` immediately with `errno = EAGAIN` (or synonymously `EWOULDBLOCK`)—signaling *"no bytes yet, do other work and try again later."*
- **Partial reads & partial writes:** `write(fd, buf, 1_000_000)` may accept only `16,384` bytes because the kernel TCP send buffer fills up, returning `16384` instead of `1000000`. Applications must buffer the remaining `983,616` bytes themselves and wait until the socket becomes writable again.

Calling non-blocking `read()` blindly in a `while (true)` loop across 10,000 sockets, however, would melt 100% of CPU scanning empty buffers. We need a kernel call that sleeps **once** until *at least one* FD becomes ready.

## `select()` vs. `poll()` and Their $O(N)$ Wall

Both classic POSIX multiplexers let one thread sleep across a batch of descriptors, yet both scale linearly ($O(N)$) with the number of *monitored* FDs regardless of how few are actually active:

- **`select(nfds, &readfds, &writefds, &exceptfds, timeout)`:** Encodes interest sets in a fixed-size **bitmask (`fd_set`, typically hardcoded `FD_SETSIZE = 1024`)**. Every call forces user space to copy three full bitmasks into the kernel, the kernel linearly scans `0 .. maxfd`, mutates the bitmasks in place (requiring user space to rebuild `fd_set` on every single loop iteration!), and returns—failing completely if any FD exceeds `1023`!
- **`poll(fds[], nfds, timeout)`:** Replaces fixed bitmasks with a caller-allocated array of `struct pollfd { int fd; short events; short revents; }`, removing the `1024` FD ceiling and keeping `events` separate from kernel-written `revents`. However, **every single `poll()` invocation still copies the entire `fds` array across Ring 3 <-> Ring 0 and walks all $N$ descriptors inside the kernel!** With 20,000 mostly idle keep-alive sockets where only 5 sockets have data, `poll()` wastes >99% of every syscall inspecting silent sockets.

## What breaks in production

Legacy C libraries, older DNS resolvers, or Ruby/Python subprocess helpers compiled against `select()` silently corrupt stack memory (`FD_SET` out-of-bounds writes) or abort whenever process file descriptors exceed `1023`—a notorious hidden bug when servers raise `ulimit -n` to `65536`! Meanwhile, servers stuck on `poll()` burn escalating kernel CPU purely scanning dormant arrays as idle WebSocket counts climb past a few thousand.

## Common mistakes

- Forgetting to preserve `fd_set` backups before calling `select()`, causing subsequent loop iterations to stop monitoring sockets that happened to be quiet on the previous tick.
- Assuming `write()` on a non-blocking socket transmits the full payload or never returns partial byte counts when downstream TCP receivers apply backpressure.
- Treating `EAGAIN` from `read()` or `accept()` as a fatal connection drop instead of cleanly ending the read drain loop until the next readiness notification.

## In practice

Always combine event-loop multiplexers with `O_NONBLOCK` sockets so unexpected spurious wakeups never freeze an entire event loop on a single blocking `read()`, audit any `FD_SETSIZE` (`select`) usage in native extensions when running high `ulimit -n` services, and inspect full kernel behavior in the [Linux select(2) manual](https://man7.org/linux/man-pages/man2/select.2.html) and [poll(2) manual](https://man7.org/linux/man-pages/man2/poll.2.html).

## Check yourself

1. Why must every socket monitored by an event loop also be flagged `O_NONBLOCK`, even after `poll()` reports it readable?
2. What two scalability/correctness flaws limit `select()` compared to `poll()`?
3. Why does `poll()` still degrade linearly as idle connection counts climb to 50,000 sockets when only 10 sockets are active?
