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

interface FdEntry {
  fd: number;
  triggerMode: TriggerMode;
  unreadBytes: number;
  edgeArmed: boolean;
}

function assertNonNegativeInt(val: number, name: string): void {
  if (!Number.isInteger(val) || val < 0) {
    throw new Error(`${name} must be a non-negative integer`);
  }
}

function assertPositiveInt(val: number, name: string): void {
  if (!Number.isInteger(val) || val <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
}

function isEligible(entry: FdEntry): boolean {
  if (entry.unreadBytes <= 0) {
    return false;
  }
  return entry.triggerMode === 'level' ? true : entry.edgeArmed;
}

export class EpollSimulator {
  private readonly entries = new Map<number, FdEntry>();
  private totalReadyScans = 0;
  private totalPollEquivalentScans = 0;

  register(fd: number, triggerMode: TriggerMode = 'level'): void {
    assertNonNegativeInt(fd, 'fd');
    if (triggerMode !== 'level' && triggerMode !== 'edge') {
      throw new Error(`unsupported triggerMode: ${String(triggerMode)}`);
    }
    if (this.entries.has(fd)) {
      throw new Error(`fd ${fd} is already registered`);
    }
    this.entries.set(fd, {
      fd,
      triggerMode,
      unreadBytes: 0,
      edgeArmed: false,
    });
  }

  unregister(fd: number): void {
    assertNonNegativeInt(fd, 'fd');
    if (!this.entries.delete(fd)) {
      throw new Error(`fd ${fd} is not registered`);
    }
  }

  private getEntry(fd: number): FdEntry {
    assertNonNegativeInt(fd, 'fd');
    const entry = this.entries.get(fd);
    if (!entry) {
      throw new Error(`fd ${fd} is not registered`);
    }
    return entry;
  }

  pushData(fd: number, bytes: number): void {
    assertPositiveInt(bytes, 'bytes');
    const entry = this.getEntry(fd);
    entry.unreadBytes += bytes;
    entry.edgeArmed = true;
  }

  read(fd: number, maxBytes: number): ReadResult {
    assertPositiveInt(maxBytes, 'maxBytes');
    const entry = this.getEntry(fd);
    const drainedBytes = Math.min(entry.unreadBytes, maxBytes);
    entry.unreadBytes -= drainedBytes;
    if (entry.unreadBytes === 0) {
      entry.edgeArmed = false;
    }
    return { drainedBytes, remainingBytes: entry.unreadBytes };
  }

  wait(maxEvents: number): ReadyEvent[] {
    assertPositiveInt(maxEvents, 'maxEvents');

    const eligible: FdEntry[] = [];
    for (const entry of this.entries.values()) {
      if (isEligible(entry)) {
        eligible.push(entry);
      }
    }
    eligible.sort((a, b) => a.fd - b.fd);

    const limit = Math.min(maxEvents, eligible.length);
    const delivered: ReadyEvent[] = [];
    for (let i = 0; i < limit; i++) {
      const entry = eligible[i];
      if (entry.triggerMode === 'edge') {
        entry.edgeArmed = false;
      }
      delivered.push({
        fd: entry.fd,
        unreadBytes: entry.unreadBytes,
        triggerMode: entry.triggerMode,
      });
    }

    this.totalReadyScans += delivered.length;
    this.totalPollEquivalentScans += this.entries.size;
    return delivered;
  }

  stats(): EpollStats {
    let readyCount = 0;
    for (const entry of this.entries.values()) {
      if (isEligible(entry)) {
        readyCount += 1;
      }
    }
    return {
      registeredCount: this.entries.size,
      readyCount,
      totalReadyScans: this.totalReadyScans,
      totalPollEquivalentScans: this.totalPollEquivalentScans,
    };
  }
}
