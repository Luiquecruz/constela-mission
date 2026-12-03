export interface AcquireResult {
  status: 'acquired' | 'blocked';
  deadlocked: boolean;
  cycle: string[] | null;
}

function compareOrdinal(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function canonicalizeCycle(raw: string[]): string[] {
  let minIdx = 0;
  for (let i = 1; i < raw.length; i++) {
    if (compareOrdinal(raw[i], raw[minIdx]) < 0) {
      minIdx = i;
    }
  }
  return [...raw.slice(minIdx), ...raw.slice(0, minIdx)];
}

export class LockManager {
  private readonly enforceLockOrder: boolean;
  private readonly lockOwner = new Map<string, string>();
  private readonly heldLocks = new Map<string, Set<string>>();
  private readonly waiters = new Map<string, string[]>();
  private readonly waitingOn = new Map<string, string>();

  constructor(enforceLockOrder = false) {
    if (typeof enforceLockOrder !== 'boolean') {
      throw new Error('enforceLockOrder must be a boolean');
    }
    this.enforceLockOrder = enforceLockOrder;
  }

  private assertId(value: unknown, label: string): string {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`${label} must be a non-empty string`);
    }
    return value;
  }

  private traceCycleFrom(startThread: string): string[] | null {
    const path: string[] = [];
    const indexByThread = new Map<string, number>();
    let curr: string | undefined = startThread;

    while (curr !== undefined) {
      if (indexByThread.has(curr)) {
        const startIdx = indexByThread.get(curr)!;
        return canonicalizeCycle(path.slice(startIdx));
      }
      indexByThread.set(curr, path.length);
      path.push(curr);

      const waitLock = this.waitingOn.get(curr);
      if (waitLock === undefined) {
        return null;
      }
      curr = this.lockOwner.get(waitLock);
    }
    return null;
  }

  acquire(threadId: string, lockId: string): AcquireResult {
    const tid = this.assertId(threadId, 'threadId');
    const lid = this.assertId(lockId, 'lockId');

    if (this.waitingOn.has(tid)) {
      throw new Error(`Thread ${tid} is already blocked waiting on lock ${this.waitingOn.get(tid)}`);
    }
    const held = this.heldLocks.get(tid);
    if (held && held.has(lid)) {
      throw new Error(`Thread ${tid} already holds lock ${lid}`);
    }

    if (this.enforceLockOrder && held) {
      for (const h of held) {
        if (compareOrdinal(lid, h) <= 0) {
          throw new Error(`Canonical lock order violation: ${lid} <= held ${h}`);
        }
      }
    }

    if (!this.lockOwner.has(lid)) {
      this.lockOwner.set(lid, tid);
      if (!held) {
        this.heldLocks.set(tid, new Set<string>([lid]));
      } else {
        held.add(lid);
      }
      return { status: 'acquired', deadlocked: false, cycle: null };
    }

    let queue = this.waiters.get(lid);
    if (!queue) {
      queue = [];
      this.waiters.set(lid, queue);
    }
    queue.push(tid);
    this.waitingOn.set(tid, lid);

    const cycle = this.traceCycleFrom(tid);
    return {
      status: 'blocked',
      deadlocked: cycle !== null,
      cycle,
    };
  }

  release(threadId: string, lockId: string): string | null {
    const tid = this.assertId(threadId, 'threadId');
    const lid = this.assertId(lockId, 'lockId');

    if (this.lockOwner.get(lid) !== tid) {
      throw new Error(`Thread ${tid} does not own lock ${lid}`);
    }

    const held = this.heldLocks.get(tid);
    if (held) {
      held.delete(lid);
      if (held.size === 0) {
        this.heldLocks.delete(tid);
      }
    }

    const queue = this.waiters.get(lid);
    if (queue && queue.length > 0) {
      const nextThread = queue.shift()!;
      if (queue.length === 0) {
        this.waiters.delete(lid);
      }
      this.waitingOn.delete(nextThread);
      this.lockOwner.set(lid, nextThread);
      let nextHeld = this.heldLocks.get(nextThread);
      if (!nextHeld) {
        nextHeld = new Set<string>();
        this.heldLocks.set(nextThread, nextHeld);
      }
      nextHeld.add(lid);
      return nextThread;
    }

    this.lockOwner.delete(lid);
    return null;
  }

  detectDeadlocks(): string[][] {
    const cycles = new Map<string, string[]>();
    const threads = [...this.waitingOn.keys()].sort(compareOrdinal);
    for (const tid of threads) {
      const cycle = this.traceCycleFrom(tid);
      if (cycle !== null) {
        const key = cycle.join('\0');
        if (!cycles.has(key)) {
          cycles.set(key, cycle);
        }
      }
    }
    return [...cycles.entries()]
      .sort((a, b) => compareOrdinal(a[0], b[0]))
      .map((entry) => entry[1]);
  }
}
