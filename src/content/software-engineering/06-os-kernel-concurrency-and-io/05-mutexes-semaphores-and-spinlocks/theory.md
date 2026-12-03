# Mutexes, Counting Semaphores, and Spinlocks

When multiple kernel threads inside the same address space update shared counters, queues, or pools concurrently, hardware cache coherence alone does not preserve multi-step invariants. Synchronizing access requires picking the right primitive—**mutexes** for strict ownership, **counting semaphores** for bounded resource pools, and **spinlocks** only for ultra-short lock hold windows.

You need: Kernel Threads, Shared Address Space, and CFS Scheduling and Memory Barriers and Weak Hardware Consistency.

## Mutex Ownership vs. Counting Semaphore Permits

Though both queue threads in the kernel (`futex` on Linux) when contended, their invariants differ fundamentally:

- **Mutex (Mutual Exclusion Lock):** Enforces strict **single-thread ownership**. Whichever thread acquires the lock (`owner = threadId`) is the **only** thread permitted to call `unlock(threadId)`. Any non-owner calling `unlock` indicates a synchronization bug and must fail loudly! On unlock, ownership transfers directly to the first queued **FIFO waiter** rather than dropping to `null` while waiters starve.
- **Counting Semaphore:** Holds an integer `permits` counter (`0 .. maxPermits`) without tracking per-thread ownership. Any thread may `release()` a permit (useful for signaling producer -> consumer completion across distinct threads or bounding database pool concurrency), waking the oldest waiting consumer directly without letting `permits` exceed `maxPermits`.

## Spinlocks vs. Sleeping Locks (Futex / Mutex)

When thread B finds a lock already held by thread A, thread B faces two options:
1. **Sleep (Mutex):** Park via the OS scheduler, paying two context switches (`sleepCpuBurnNs = 2 * contextSwitchNs`), burning zero CPU while sleeping, and waking at `holdDurationNs + 2 * contextSwitchNs`.
2. **Spinlock:** Loop continuously polling an atomic cache line in CPU registers (`spinCpuBurnNs = ceil(holdDurationNs / spinPollNs) * spinPollNs`). Spinning wastes 100% of one CPU core during the hold, yet avoids sleeping completely when hold time stays shorter than one round-trip context switch!

Modern hybrid locks (**adaptive futexes**) spin briefly for a few hundred nanoseconds, then fall back cleanly to kernel sleep if the holder remains preempted.

## What breaks in production

Spinning unconditionally inside user-space code runs directly into disaster on multi-tenant VMs or CFS containers: if the thread holding the spinlock gets **preempted off the core** by the OS scheduler (`holdDuration` stretches from `200 ns` to `10 ms`!), spinning peers waste 100% of remaining cores burning busy-wait loops instead of yielding CPU to let the lock holder finish!

## Common mistakes

- Allowing any arbitrary non-owner thread to call `unlock()` on a mutex, silently breaking mutual exclusion invariants and leaving critical sections unprotected under concurrent writes.
- Failing to hand off mutex ownership directly to the next FIFO queued waiter upon `unlock()`, causing queued threads to hang or lose fairness against incoming callers.
- Choosing user-space spinlocks when critical section hold durations exceed `2 * contextSwitchNs` or include blocking syscalls/I/O, saturating CPU cores completely for zero gain.

## In practice

Default to standard OS sleeping mutexes (`futex` / `std::sync::Mutex` / `lock`) for application synchronization, reach for bounded counting semaphores to throttle concurrent downstream DB or RPC connections cleanly, and reserve spinlocks strictly for non-preemptible kernel code or tiny lock-free sub-microsecond critical sections.

## Check yourself

1. Why must a **Mutex** reject an `unlock()` call from a thread other than its current owner, whereas a **Counting Semaphore** permits cross-thread `release()`?
2. Why does a spinlock degrade catastrophically if the lock holder gets preempted off CPU for `5 ms`?
3. Around what hold-time crossover point does sleeping (`mutex`) consume less CPU than busy spinning (`spinlock`)?
