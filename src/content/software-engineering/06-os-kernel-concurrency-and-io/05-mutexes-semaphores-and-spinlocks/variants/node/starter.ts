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

export class Mutex {
  tryLock(_threadId: string): boolean {
    throw new Error('Not implemented');
  }

  lock(_threadId: string): 'acquired' | 'queued' {
    throw new Error('Not implemented');
  }

  unlock(_threadId: string): string | null {
    throw new Error('Not implemented');
  }

  state(): MutexState {
    throw new Error('Not implemented');
  }
}

export class CountingSemaphore {
  constructor(_maxPermits: number, _initialPermits: number) {
    throw new Error('Not implemented');
  }

  acquire(_threadId: string): 'acquired' | 'queued' {
    throw new Error('Not implemented');
  }

  release(): string | null {
    throw new Error('Not implemented');
  }

  state(): SemaphoreState {
    throw new Error('Not implemented');
  }
}

export function compareSpinVsSleep(_config: SpinVsSleepConfig): SpinVsSleepResult {
  throw new Error('Not implemented');
}
