# Kernel Threads, Shared Address Space, and CFS Scheduling

Processes give strong memory walls at the cost of IPC serialization whenever workers share live state. When parallel workers inside one application must share massive read/write caches directly in RAM, the OS schedules **kernel threads** (`pthread` / OS threads)—distinct schedulable `task_struct` execution contexts sharing one common virtual address space.

You need: OS Processes, Copy-on-Write Fork, and Isolation.

## What Threads Share vs. What Every Thread Owns

Creating a thread on Linux invokes `clone(CLONE_VM | CLONE_FILES | ...)`—creating a new scheduler entity while deliberately omitting `mm_struct` duplication:

- **Shared Across All Threads in a Process:** The entire virtual Heap, static `.data`/`.bss` segments, immutable `.text` machine code, and the process's open **file descriptor table**. Sharing pointers directly in RAM lets worker threads pass references in nanoseconds with zero serialization copies!
- **Private to Each Individual Thread:** A dedicated **user call stack** (and kernel stack), CPU register file (instruction pointer `IP`, `SP`, `FP`, general registers), thread-local storage (`TLS`), and kernel scheduling priority/state (`RUNNING`, `RUNNABLE`, `SLEEPING`).

Because threads share virtual address tables (`CR3`), switching between two threads of the **same process** skips full MMU TLB address-space invalidations—making intra-process thread context switches noticeably cheaper than cross-process switches, though still paying register save/restore and L1/L2 cache contention!

## Preemptive Time-Slicing and Linux CFS (`vruntime`)

When 32 runnable threads compete for `4` physical CPU cores, the OS kernel uses periodic hardware timer interrupts to **preempt** running threads fairly so no single `while (true)` CPU loop starves peers forever. Linux's **Completely Fair Scheduler (CFS)** models an ideal multitasking processor using a **Red-Black Tree** ordered by each thread's **`vruntime` (virtual runtime)**:

- Threads executing heavy CPU bursts accumulate higher `vruntime` (weighted inversely by `nice` priority) and drift rightward down the Red-Black tree.
- Threads waking up from blocking disk/network I/O spent minimal CPU and retain lower `vruntime`—sitting at the **leftmost** tree node (`O(1)` cached pointer) so interactive I/O threads preempt pure batch crunchers quickly without fixed round-robin stalls!

## What breaks in production

Spawning thousands of unrestricted OS worker threads per container saturates `1–8 MiB` thread stacks rapidly, triggers massive kernel scheduler Red-Black tree thrashing and cross-core L1/L2 cache eviction storms (**oversubscription**), and lets noisy threads starve CPU-throttled Kubernetes pods once `cfs_quota_us` exhausts mid-period (`100 ms` CFS throttling freezes!).

## Common mistakes

- Assuming spawning 500 OS threads on an 8-core container multiplies throughput by 500× rather than creating severe context-switch thrashing and CPU cache pollution (**thread oversubscription**).
- Reading/mutating shared heap variables across threads without atomic operations, barriers, or locks merely because pointers sit in the same virtual address space (**data races**).
- Sizing thread pools blindly to system host cores without accounting for container **cgroups CPU quotas**, hitting periodic `100 ms` CFS quota stalls!

## In practice

Size CPU-bound worker thread pools strictly near available **container CPU quota cores** (e.g., `1×`–`2×` vCPUs, never `500` threads), enforce clean shared-state synchronization, monitor Linux `nr_throttled` / `throttled_time` alongside context-switch rates (`vmstat`/`pidstat -w`), and pin latency-sensitive I/O paths away from runaway background batch pools.

## Check yourself

1. Why does switching between two threads in the same process cost less than switching between two completely separate processes, yet still slow down hot loops?
2. How does Linux CFS's **`vruntime`** Red-Black tree favor latency-sensitive I/O threads over pure CPU batch loops?
3. What causes **CPU oversubscription** when spinning up 400 CPU-bound OS threads on a 4-vCPU container?
