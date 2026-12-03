# System Calls, Context Switching, and Batching Cost

Crossing between **User Mode (`Ring 3`)** and **Kernel Mode (`Ring 0`)** via a system call (`read`, `write`, `recv`, `epoll_wait`) costs tens to hundreds of nanoseconds even when zero I/O blocks—and triggers orders-of-magnitude heavier cache and TLB damage whenever the kernel puts the thread to sleep and switches CPU cores. Batching small operations in user space slashes this trap overhead dramatically.

You need: User Mode (Ring 3) vs. Kernel Mode (Ring 0) and Call Stack Frames, Frame Pointers, and Stack Pointers.

## Mode Switch vs. Full Context Switch

Not all system calls cost the same CPU budget:

- **Mode Switch (`2 * modeSwitchNs`):** Invoking `syscall` saves user instruction/stack pointers, elevates CPU privilege to Ring 0, verifies arguments, runs kernel logic (`perByteCopyNs * bytes`), and executes `sysret` back to Ring 3 on the exact same thread. Even under KPTI mitigations, mode switches cost roughly `100–400 ns` total.
- **Full Context Switch (`contextSwitchNs + cacheRefillPenaltyNs`):** Whenever a syscall must block (reading an empty socket, hitting disk cache miss, waiting on a lock), the kernel suspends the running thread, restores another runnable thread's registers and kernel stack, swaps virtual page tables if switching processes, and leaves cold **L1/L2 caches and TLB entries** that cause thousands of cycles of downstream cache misses (`cacheRefillPenaltyNs`) once resumed!

## Amortizing Syscall Traps via User-Space Batching

Issuing `write(fd, 16 bytes)` 10,000 times triggers `10,000` round-trip Ring 3 <-> Ring 0 traps even when data bytes copy in nanoseconds. Accumulating non-blocking writes in a user-space buffer of bounded byte capacity (`batchBufferBytes`) and pending operation count (`maxPendingOps`) coalesces hundreds of tiny calls into a single `write` or `writev` vectored syscall:

- Total bytes copied remain identical (`bytes * perByteCopyNs`), while fixed `2 * modeSwitchNs` trap fees divide cleanly by batch size!
- **Flush Discipline:** Buffers flush cleanly before adding an overflowing non-blocking item, immediately upon hitting exact `batchBufferBytes` or `maxPendingOps` capacity, strictly **before** executing any blocking operation (`forcesContextSwitch = true`) so ordering stays preserved, and **always** at stream completion (**trailing partial flush**) so buffered bytes are never silently dropped!

## What breaks in production

Unbuffered logging writers, naive ORM row-by-row network flushes, or chatty micro-RPC loops saturate 100% CPU in kernel mode at tiny throughput (`MB/sec`) purely from constant `write` traps—while conversely, buggy user-space `BufWriter` wrappers that skip final `flush()` on shutdown or crash lose the last few hundred kilobytes of audit records sitting silently in Ring 3 RAM!

## Common mistakes

- Forgetting to flush the trailing non-empty user-space buffer at the end of a stream, silently losing buffered tail writes or reporting artificially deflated syscall counts.
- Confusing lightweight Ring 3 <-> Ring 0 **mode switches** (non-blocking syscalls returning immediately) with full scheduler **context switches** that invalidate L1/L2 caches and trigger expensive refill penalties.
- Allowing buffered writes to wait past a blocking operation (`forcesContextSwitch = true`) instead of flushing accumulated bytes first to maintain write-ordering semantics.

## In practice

Always wrap hot network sockets and disk logs in explicit buffered writers (`BufWriter`, `BufferedStream`, corking/`writev`), enforce bounded batch limits (`64 KiB` buffers plus explicit timeout or op-count flushes) so tail latency stays predictable, and tie flush hooks cleanly into shutdown handlers (`finally`, `defer`, `Dispose`).

## Check yourself

1. Why does sending `1,000` separate `64`-byte writes cost dramatically more CPU than sending `1` coalesced `64,000`-byte write even though both copy `64,000` bytes?
2. What extra hardware penalties accompany a **context switch** compared to a non-blocking **mode switch**?
3. Why must a buffered writer flush any pending non-blocking batch before executing a blocking (`forcesContextSwitch = true`) syscall and again at end-of-stream?
