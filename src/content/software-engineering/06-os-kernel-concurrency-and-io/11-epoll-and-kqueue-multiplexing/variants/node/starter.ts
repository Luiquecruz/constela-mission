export type TriggerMode = 'level' | 'edge';

export interface ReadyEvent {
  fd: number;
  unreadBytes: number;
  triggerMode: TriggerMode;
}

export interface ReadResult {
  drainedBytes: number;
  remainingBytes: number;
}

export interface EpollStats {
  registeredCount: number;
  readyCount: number;
  totalReadyScans: number;
  totalPollEquivalentScans: number;
}

export class EpollSimulator {
  register(fd: number, triggerMode: TriggerMode = 'level'): void {
    throw new Error('TODO: implement register');
  }

  unregister(fd: number): void {
    throw new Error('TODO: implement unregister');
  }

  pushData(fd: number, bytes: number): void {
    throw new Error('TODO: implement pushData');
  }

  read(fd: number, maxBytes: number): ReadResult {
    throw new Error('TODO: implement read');
  }

  wait(maxEvents: number): ReadyEvent[] {
    throw new Error('TODO: implement wait');
  }

  stats(): EpollStats {
    throw new Error('TODO: implement stats');
  }
}
