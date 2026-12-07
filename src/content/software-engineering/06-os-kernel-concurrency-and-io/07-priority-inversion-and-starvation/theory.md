# Priority Inversion, Priority Inheritance, and Starvation

Mutexes serialize access cleanly across threads, yet naive fixed-priority schedulers interact dangerously with lock contention: a **low-priority** thread holding a shared mutex can end up delaying an urgent **high-priority** thread indefinitely—not merely by lock hold time, but by unbounded preemption from unrelated **medium-priority** workers!

You need: Deadlocks, Wait-For Graphs, and Coffman Prevention and Priority Queues with Sift Up and Sift Down.

## How Unbounded Priority Inversion Unfolds

Consider three threads on a priority scheduler (`High > Medium > Low`):

1. `Low` acquires mutex `M` to write a quick shared telemetry record.
2. `High` wakes up (handling an urgent health probe or flight bus frame) and tries `lock(M)`—blocking inside `M`'s waiter queue waiting for `Low` to finish!
3. Before `Low` finishes and unlocks `M`, unrelated CPU-heavy `Medium` tasks become runnable. Because `Medium > Low`, the scheduler **preempts `Low` off CPU indefinitely**, running `Medium` instead!

Even though `High` strictly outranks `Medium`, `High` stays stalled indirectly behind `Medium` because `Low` cannot run long enough to call `unlock(M)` (**unbounded priority inversion**—famously resetting the Mars Pathfinder spacecraft bus repeatedly in production!).

## Mitigations: Priority Inheritance and Aging

Operating systems eliminate unbounded priority inversion and starvation through two complementary scheduler policies:

- **Priority Inheritance Protocol (PI-Mutex / PI-Futex):** The instant high-priority thread `H` blocks on lock `M` held by low-priority `L`, the kernel temporarily boosts `L`'s scheduling priority up to `H`'s priority (`effectivePriority(L) = max(L, H)`). Now unrelated `Medium` threads **cannot preempt `L`**! Once `L` releases `M`, its priority reverts cleanly back to normal and `H` acquires `M` immediately. Note that Linux PI-futexes propagate boosts transitively across lock chains (`H -> M2 -> L`).
- **Priority Ceiling Protocol:** Assigns every shared lock a fixed ceiling priority equal to the highest thread priority that ever acquires it, immediately elevating any holder upon lock acquisition to bound blocking to at most one critical section.
- **Starvation Prevention via Aging:** In strict priority queues or reader-preferring RW-locks, continuous high-priority arrivals or concurrent readers can starve waiting lower-priority jobs forever. Incrementing waiting priority gradually over time (**aging**, built naturally into Linux CFS `vruntime`) guarantees bounded wait times for every runnable thread.

## What breaks in production

Latency-critical database checkpoint threads or heartbeats blocked on a mutex held by an idle background log-compaction worker suffer multi-second stalls when unrelated medium-priority batch traffic saturates CPU cores under static `SCHED_FIFO` or unweighted worker queues—while reader-preferring RW-locks stall incoming schema/config writers indefinitely under constant read traffic!

## Common mistakes

- Allowing reader-heavy read-write locks to continuously admit newly arriving readers while a writer sits queued, causing **writer starvation** across minutes of steady read load.
- Using static strict priorities without aging or priority inheritance when low-priority background workers share any mutex or thread pool with urgent health-check or control-plane handlers.
- Confusing priority inversion (scheduler preemption delaying a lock holder) with true circular wait deadlock (where cycles wait indefinitely even with zero medium-priority interference).

## In practice

Prefer Linux `PI` mutexes (`pthread_mutexattr_setprotocol(PTHREAD_PRIO_INHERIT)`) in strict real-time workloads, isolate critical control-plane loops onto dedicated lock-free paths avoiding shared background locks completely, favor fair or **writer-preferring RW-locks**, and rely on CFS virtual-runtime aging for mixed server queues.

## Check yourself

1. Trace the exact 3-thread scenario (`High`, `Medium`, `Low`) that turns a `1 ms` critical section into an unbounded hang without priority inheritance.
2. How does **Priority Inheritance** stop `Medium` from starving `Low` while `High` awaits lock `M`?
3. Explain how a **reader-preferring RW-lock** produces **writer starvation** under heavy read load.
