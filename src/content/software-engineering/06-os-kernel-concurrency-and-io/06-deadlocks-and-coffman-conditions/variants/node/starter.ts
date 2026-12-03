export interface AcquireResult {
  status: 'acquired' | 'blocked';
  deadlocked: boolean;
  cycle: string[] | null;
}

export class LockManager {
  constructor(_enforceLockOrder = false) {
    throw new Error('Not implemented');
  }

  acquire(_threadId: string, _lockId: string): AcquireResult {
    throw new Error('Not implemented');
  }

  release(_threadId: string, _lockId: string): string | null {
    throw new Error('Not implemented');
  }

  detectDeadlocks(): string[][] {
    throw new Error('Not implemented');
  }
}
