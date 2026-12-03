export interface MutexState {
  owner: string | null;
  waiters: string[];
}

export interface SemaphoreState {
  permits: number;
  maxPermits: number;
  waiters: string[];
}

export interface SpinVsSleepConfig {
  holdDurationNs: number;
  contextSwitchNs: number;
  spinPollNs: number;
}

export interface SpinVsSleepResult {
  spinCpuBurnNs: number;
  spinWakeupLatencyNs: number;
  sleepCpuBurnNs: number;
  sleepWakeupLatencyNs: number;
  recommended: 'spinlock' | 'mutex';
}

function assertThreadId(threadId: unknown): string {
  if (typeof threadId !== 'string' || threadId.trim().length === 0) {
    throw new Error('threadId must be a non-empty string');
  }
  return threadId;
}

export class Mutex {
  private owner: string | null = null;
  private readonly waiters: string[] = [];

  tryLock(threadId: string): boolean {
    const id = assertThreadId(threadId);
    if (this.owner === id || this.waiters.includes(id)) {
      throw new Error(`Thread ${id} already holds or waits on this mutex`);
    }
    if (this.owner === null) {
      this.owner = id;
      return true;
    }
    return false;
  }

  lock(threadId: string): 'acquired' | 'queued' {
    const id = assertThreadId(threadId);
    if (this.owner === id || this.waiters.includes(id)) {
      throw new Error(`Thread ${id} already holds or waits on this mutex`);
    }
    if (this.owner === null) {
      this.owner = id;
      return 'acquired';
    }
    this.waiters.push(id);
    return 'queued';
  }

  unlock(threadId: string): string | null {
    const id = assertThreadId(threadId);
    if (this.owner !== id) {
      throw new Error(`Thread ${id} cannot unlock mutex owned by ${String(this.owner)}`);
    }
    if (this.waiters.length > 0) {
      const next = this.waiters.shift()!;
      this.owner = next;
      return next;
    }
    this.owner = null;
    return null;
  }

  state(): MutexState {
    return { owner: this.owner, waiters: [...this.waiters] };
  }
}

export class CountingSemaphore {
  private readonly maxPermits: number;
  private permits: number;
  private readonly waiters: string[] = [];

  constructor(maxPermits: number, initialPermits: number) {
    if (!Number.isSafeInteger(maxPermits) || maxPermits < 1 || maxPermits > 100_000) {
      throw new Error('maxPermits must be an integer between 1 and 100,000');
    }
    if (!Number.isSafeInteger(initialPermits) || initialPermits < 0 || initialPermits > maxPermits) {
      throw new Error('initialPermits must be an integer between 0 and maxPermits');
    }
    this.maxPermits = maxPermits;
    this.permits = initialPermits;
  }

  acquire(threadId: string): 'acquired' | 'queued' {
    const id = assertThreadId(threadId);
    if (this.waiters.includes(id)) {
      throw new Error(`Thread ${id} is already waiting on semaphore`);
    }
    if (this.permits > 0) {
      this.permits--;
      return 'acquired';
    }
    this.waiters.push(id);
    return 'queued';
  }

  release(): string | null {
    if (this.waiters.length > 0) {
      return this.waiters.shift()!;
    }
    if (this.permits >= this.maxPermits) {
      throw new Error('Semaphore permits cannot exceed maxPermits');
    }
    this.permits++;
    return null;
  }

  state(): SemaphoreState {
    return {
      permits: this.permits,
      maxPermits: this.maxPermits,
      waiters: [...this.waiters],
    };
  }
}

export function compareSpinVsSleep(config: SpinVsSleepConfig): SpinVsSleepResult {
  if (!config || typeof config !== 'object') {
    throw new Error('config must be an object');
  }
  const { holdDurationNs, contextSwitchNs, spinPollNs } = config;
  if (
    typeof holdDurationNs !== 'number' ||
    !Number.isFinite(holdDurationNs) ||
    holdDurationNs <= 0
  ) {
    throw new Error('holdDurationNs must be finite > 0');
  }
  if (
    typeof contextSwitchNs !== 'number' ||
    !Number.isFinite(contextSwitchNs) ||
    contextSwitchNs <= 0
  ) {
    throw new Error('contextSwitchNs must be finite > 0');
  }
  if (typeof spinPollNs !== 'number' || !Number.isFinite(spinPollNs) || spinPollNs <= 0) {
    throw new Error('spinPollNs must be finite > 0');
  }

  const spinCpuBurnNs = Math.ceil(holdDurationNs / spinPollNs) * spinPollNs;
  const spinWakeupLatencyNs = spinCpuBurnNs;
  const sleepCpuBurnNs = 2 * contextSwitchNs;
  const sleepWakeupLatencyNs = holdDurationNs + 2 * contextSwitchNs;
  const recommended = spinCpuBurnNs < sleepCpuBurnNs ? 'spinlock' : 'mutex';

  return {
    spinCpuBurnNs,
    spinWakeupLatencyNs,
    sleepCpuBurnNs,
    sleepWakeupLatencyNs,
    recommended,
  };
}
