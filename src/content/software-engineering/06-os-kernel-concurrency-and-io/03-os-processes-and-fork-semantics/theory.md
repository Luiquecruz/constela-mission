# OS Processes, Copy-on-Write Fork, and Isolation

When a server runs untrusted tenant plugins or needs rock-solid fault containment, running independent workers inside separate **OS Processes** prevents a crash in one worker from corrupting the memory of another. Far from copying gigabytes of RAM upfront on process creation, modern Unix kernels clone processes cleanly in microseconds using **Copy-on-Write (`COW`) `fork()`** page-table sharing.

You need: System Calls, Context Switching, and Batching Cost.

## Kernel Descriptors and Virtual Memory Isolation

Inside the OS kernel, every running execution unit maps to a kernel control structure (`task_struct` on Linux) holding process ID (`PID`), credentials, signal masks, open file descriptor table pointers, CPU scheduling metrics, and a pointer to its private top-level **virtual memory descriptor (`mm_struct`)**:

- **Private Address Space:** Pointer corruption inside Worker Process A hits strictly Process A's mapped virtual pages; Worker Process B never shares mutable virtual page mappings unless both opt explicitly into shared memory (`shm_open` / `mmap(MAP_SHARED)`).
- **Fault Containment:** An unhandled segmentation fault or OOM crash terminates only that child worker, letting a lightweight supervisor restart it immediately without dropping healthy peers.

## How Copy-on-Write `fork()` Works

Calling `fork()` duplicates the parent's page tables rather than copying physical DRAM byte-for-byte:
1. Kernel duplicates the parent's `mm_struct` virtual page entries and marks shared writable parent+child physical pages **read-only** across both page tables.
2. As long as both workers only *read* immutable `.text` code, configuration dictionaries, or preloaded ML weights (such as pre-forked Gunicorn/Unicorn web workers), **zero physical RAM copies occur**!
3. The instant either parent or child **writes** to a shared page (including mutating reference counts on read objects!), the MMU raises a write page fault: the kernel copies *only that single 4 KiB page* into a fresh writable physical frame for the writing process.

After a child terminates, its minimal `task_struct` exit status stays inside the kernel process table as a **zombie (`Z` state)** until its parent calls `waitpid()`.

## What breaks in production

A pre-forked Python/Ruby web cluster loads a `2 GiB` in-memory feature table before calling `fork()`, expecting zero extra RAM per worker—then breaks **Copy-on-Write** immediately as soon as requests read those cached objects in CPython, because incrementing Python reference counts (`ob_refcnt++`) mutates every touched 4 KiB object header page and triggers cascading `2 GiB × workers` physical memory exhaustion (`OOMKilled`)!

## Common mistakes

- Forgetting to call `wait()`/`waitpid()` in long-lived supervisor processes that spawn short-lived child jobs, exhausting OS PID tables cleanly with leaked zombie entries.
- Expecting garbage-collected or reference-counted heaps (like CPython objects or moving GCs) to stay shared across `fork()` under traffic when reference-count updates or GC mark bits dirty pages constantly.
- Calling `fork()` inside an already multi-threaded parent process and then doing non-async-signal-safe work (such as `malloc` or lock acquisition) before `exec()`, risking instant deadlocks on locks held by non-cloned sibling threads!

## In practice

Preload immutable lookup files into OS `mmap(PROT_READ)` buffers or read-only frozen structures (`gc.freeze()` before `fork()` in Python) prior to forking workers, always supervise child exits via `waitpid` (`SIGCHLD` handlers), and prefer `posix_spawn()` or `fork()` -> immediate `execve()` in multi-threaded services.

## Check yourself

1. Why does `fork()` duplicate page tables marked read-only instead of eagerly copying all parent RAM pages?
2. How can simply reading a Python dictionary inside a forked child worker trigger Copy-on-Write physical page faults?
3. What leaks inside the OS kernel if a parent spawns thousands of finished child processes without ever calling `waitpid()`?
