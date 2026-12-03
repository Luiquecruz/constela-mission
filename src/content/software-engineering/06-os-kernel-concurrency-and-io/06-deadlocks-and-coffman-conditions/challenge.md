Implement `LockManager` in TypeScript simulating exclusive lock acquisition, wait-for graph deadlock detection, and optional canonical lock-ordering prevention:

- **`constructor(enforceLockOrder = false)`**
- **`acquire(threadId: string, lockId: string): AcquireResult`**:
  - Validate non-empty trimmed `threadId` and `lockId`. Reject if `threadId` already owns `lockId` or is already blocked waiting on any lock.
  - When `enforceLockOrder === true`, reject if any lock `held` currently owned by `threadId` satisfies `compareOrdinal(lockId, held) <= 0`.
  - If `lockId` is free: assign owner = `threadId`, record in `heldLocks`, return `{ status: 'acquired', deadlocked: false, cycle: null }`.
  - If `lockId` is held: enqueue `threadId` in FIFO waiters for `lockId`, record wait edge `threadId -> lockId`, and check whether `threadId` now sits on (or reaches) a wait-for cycle (`curr -> owner(waitLock)`). If a cycle exists, rotate it to start at its lowest ordinal thread ID and return `{ status: 'blocked', deadlocked: true, cycle }`; else `{ status: 'blocked', deadlocked: false, cycle: null }`.
- **`release(threadId: string, lockId: string): string | null`**:
  - Validate `threadId` currently owns `lockId`; remove ownership, pop head FIFO waiter if any (clearing its wait edge and granting ownership) and return woken thread ID or `null`.
- **`detectDeadlocks(): string[][]`**:
  - Scan all blocked threads across the wait-for graph, collect every distinct cycle rotated to start at its lowest ordinal thread ID, and return sorted lexicographically by joined elements.
