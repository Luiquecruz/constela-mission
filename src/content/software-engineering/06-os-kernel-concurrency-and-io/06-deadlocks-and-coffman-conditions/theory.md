# Deadlocks, Wait-For Graphs, and Coffman Prevention

When two or more kernel threads wait permanently for locks held by one another, every involved worker stops making forward progress forever while holding precious memory and file descriptors. Preventing or detecting **deadlocks** relies on understanding the four **Coffman Conditions** and modeling contention explicitly via a **Wait-For Graph**.

You need: Mutexes, Counting Semaphores, and Spinlocks.

## The Four Coffman Conditions

A true resource deadlock exists if and only if **all four** Coffman conditions hold simultaneously:

1. **Mutual Exclusion:** Each lock permits at most one thread holder at a time.
2. **Hold and Wait:** Threads hold at least one acquired lock while blocking to request additional locks.
3. **No Preemption:** Locks cannot be forcefully stripped away by the kernel; only the holding owner releases them.
4. **Circular Wait:** A closed directed cycle `T1 -> T2 -> ... -> Tk -> T1` exists in the **wait-for graph**, where each thread waits on a lock currently held by the next thread in the ring.

Breaking **any single one** of these four conditions mathematically prevents deadlocks cleanly—without eliminating concurrency!

## Wait-For Graph Detection vs. Canonical Lock Ordering

When arbitrary lock order is permitted, runtime deadlock detectors (**like Linux `lockdep` or InnoDB's lock wait graph**) trace directed edges `waitingThread -> owner(requestedLock)`:

- Checking only immediate 2-thread swaps (`T1 <-> T2`) misses **3-hop and multi-hop cycles** (`T1 -> T2 -> T3 -> T1`) silently!
- Walking the full wait-for graph whenever a thread blocks catches cycles of arbitrary length immediately so transactions can abort or alert cleanly.

Better yet, breaking **Condition #4 (Circular Wait)** eliminates deadlocks upfront at zero runtime graph-scan cost: assign every lock a strict **canonical total order** (`lockId_A < lockId_B`), and forbid acquiring a lock whose ID is less than or equal to any lock that thread already holds. Without backward edges, cycles become impossible by graph induction!

## What breaks in production

A payment settlement worker acquires locks `[account_A, account_B]` in caller argument order while an incoming transfer simultaneously locks `[account_B, account_A]`—or three microservice transactions lock `[order, inventory, ledger]`, `[inventory, ledger, account]`, and `[ledger, order]`—freezing worker thread pools completely at 0% CPU until health checks kill the fleet!

## Common mistakes

- Checking only direct 2-thread mutual swaps (`owner(lockNeeded) waits on myLock`) instead of traversing full transitive multi-hop cycles across all blocked threads in the wait-for graph.
- Allowing canonical lock-ordering prevention to permit acquiring an equal or lower-ordered lock (`lockId <= maxHeldLock`) without rejecting the violation upfront.
- Assuming non-reentrant mutexes allow the exact same thread to `acquire(lock)` twice recursively without self-deadlocking or failing loudly.

## In practice

Establish and enforce a strict global lock hierarchy across multi-lock operations (such as sorting account IDs `min(a, b)` before locking both in transfer operations), replace nested critical sections with lock-free atomic updates or `tryLock` + jittered backoff where total order isn't feasible, and enable runtime lock-order validators (`lockdep`, Go `-race`) in staging suites.

## Check yourself

1. Which specific Coffman condition does sorting `[accountFrom, accountTo]` lexicographically before acquiring locks break?
2. Why does a deadlock detector checking only `T1 waits for T2` and `T2 waits for T1` fail silently on a 3-thread ring?
3. If `enforceLockOrder` blocks acquiring `lockB` while holding `lockB` (`lockB <= lockB`), why does that also eliminate single-thread self-deadlock?
