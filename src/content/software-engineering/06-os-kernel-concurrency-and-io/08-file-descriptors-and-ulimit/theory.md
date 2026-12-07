# File Descriptors, Per-Process Tables, and ulimit Exhaustion

On POSIX operating systems, nearly every resource a running program touches—regular files, TCP sockets, pipes, epoll instances, and TTYs—is exposed through a non-negative integer handle called a **file descriptor (FD)**. Understanding how the kernel indexes per-process descriptor tables, reference-counts shared Open File Descriptions, and enforces `RLIMIT_NOFILE` explains both why `EMFILE: too many open files` crashes production services and why closing a duplicated FD does not always drop the underlying TCP connection.

You need: OS Processes, Copy-on-Write Fork, and Isolation.

## Two Kernel Tables: Per-Process FD vs. Open File Description

Every Linux process carries its own **file descriptor table** (`fdtable` inside `files_struct`), while the kernel globally tracks active I/O sessions in the **Open File Description (OFD) table**:

```
Process A fdtable          Kernel Open File Descriptions         Kernel Inode / Socket
  fd 0 ──────────────────▶ [OFD #1: stdin,  refCount = 1] ──────▶ /dev/pts/0
  fd 1 ──────────────────▶ [OFD #2: stdout, refCount = 1] ──────▶ pipe:[912]
  fd 2 ──────────────────▶ [OFD #3: stderr, refCount = 1] ──────▶ /dev/pts/0
  fd 3 ──────┐
             ├──(dup)────▶ [OFD #7: app.log, refCount = 2] ─────▶ inode 48291
  fd 4 ──────┘
```

This indirection cleanly separates process-local handles from kernel I/O state:

- **Lowest-Free-FD Allocation (`fd >= 0`):** POSIX mandates that `open()`, `socket()`, and `dup()` always return the **lowest-numbered unused file descriptor** in the calling process's table (`fd 0`, `1`, and `2` start reserved for `stdin`, `stdout`, and `stderr`). Closing `fd 3` frees slot `3` immediately for the very next `open()` call.
- **Reference-Counted OFDs Across `dup()` and `fork()`:** Calling `dup(oldFd)` allocates a new slot in the process's FD table pointing to the **exact same Open File Description**, incrementing that OFD's `refCount`. Calling `close(fd 3)` clears slot `3` and decrements `refCount`, yet leaves the file or socket **open** until the final referencing FD closes (`refCount == 0`).

## Soft Limits, Hard Limits, and `EMFILE` vs. `ENFILE`

Linux caps open file descriptors per process using `RLIMIT_NOFILE` (configured via `ulimit -n` or systemd `LimitNOFILE=`):

- **Soft limit (`rlim_cur`):** The active ceiling enforced on every `open()`, `accept()`, `pipe()`, or `dup()` call. Default values on unconfigured Linux distributions often sit around `1024`—far too small for web proxies or API servers holding thousands of concurrent client sockets! Any allocation attempt when the process already holds slots up to `softLimit - 1` (or when no unused FD exists below `softLimit`) fails immediately with `EMFILE` (*Too many open files*). A process can raise or lower its own soft limit up to `hardLimit`.
- **Hard limit (`rlim_max`):** The maximum ceiling the process may raise `softLimit` toward without elevated `CAP_SYS_RESOURCE` privilege.
- **System-wide limit (`fs.file-max` -> `ENFILE`):** Even if per-process `ulimit -n` sits at `65536`, the entire OS kernel enforces a global OFD limit across all processes, returning `ENFILE` if exhausted.

## What breaks in production

A default `ulimit -n 1024` container running an HTTP reverse proxy or database connection pool silently refuses incoming TLS handshakes with `EMFILE` under modest traffic spikes, often taking down health checks, DNS resolution (which needs ephemeral UDP sockets), and log-file rotation at the exact same moment because logging frameworks also need free FD slots below `softLimit`.

## Common mistakes

- Assuming `close(fd)` immediately tears down a socket or deletes an unlinked temporary file without checking whether a `dup()` copy or forked worker process still holds an extra FD pointing to the same Open File Description (`refCount > 0`).
- Raising `LimitNOFILE` in shell startup scripts instead of the service manager (`systemd` unit or container runtime), leaving daemonized worker processes stuck at the default `1024` soft limit.
- Forgetting to reserve error-handling headroom or leak-track long-lived FDs when accept loops hit `EMFILE`, trapping epoll loops spinning infinitely on an unaccepted listening socket.

## In practice

Inspect live per-process limits in `/proc/<pid>/limits` and open slots in `/proc/<pid>/fd`, configure generous container/service `LimitNOFILE` ceilings (`65536`+), always close descriptors in deterministic `finally` / `try-finally` / `using` / `with` guards, and verify `dup`/`fork` inheritance rules via the [Linux open(2) manual](https://man7.org/linux/man-pages/man2/open.2.html) and [dup(2) specification](https://man7.org/linux/man-pages/man2/dup.2.html).

## Check yourself

1. Why do `open()` and `dup()` always scan for the **lowest unused** non-negative integer instead of monotonically incrementing forever?
2. After `fd4 = dup(fd3)` followed by `close(fd3)`, why does the underlying kernel socket or unlinked file remain alive?
3. What is the exact operational difference between `EMFILE` (`RLIMIT_NOFILE`) and `ENFILE` (`fs.file-max`) during an incident?
