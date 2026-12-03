export type DescriptorKind = 'file' | 'socket' | 'pipe' | 'tty';

export interface CloseResult {
  closedFd: number;
  underlyingReleased: boolean;
}

export interface FdTableStats {
  softLimit: number;
  hardLimit: number;
  openFdCount: number;
  activeOfdCount: number;
  lowestFreeFd: number | null;
}

interface OpenFileDescription {
  path: string;
  kind: DescriptorKind;
  refCount: number;
}

const MAX_HARD_LIMIT = 65536;
const VALID_KINDS = new Set<DescriptorKind>(['file', 'socket', 'pipe', 'tty']);

function assertValidInt(value: number, name: string): void {
  if (!Number.isInteger(value)) {
    throw new Error(`${name} must be an integer`);
  }
}

export class FileDescriptorTable {
  private softLimit: number;
  private readonly hardLimit: number;
  private nextOfdId = 1;
  private readonly fdToOfd = new Map<number, number>();
  private readonly ofds = new Map<number, OpenFileDescription>();

  constructor(softLimit: number, hardLimit: number) {
    assertValidInt(softLimit, 'softLimit');
    assertValidInt(hardLimit, 'hardLimit');
    if (softLimit < 3 || hardLimit < softLimit || hardLimit > MAX_HARD_LIMIT) {
      throw new Error('limits must satisfy 3 <= softLimit <= hardLimit <= 65536');
    }
    this.softLimit = softLimit;
    this.hardLimit = hardLimit;

    this.allocateInitialStdio(0, '/dev/stdin');
    this.allocateInitialStdio(1, '/dev/stdout');
    this.allocateInitialStdio(2, '/dev/stderr');
  }

  private allocateInitialStdio(fd: number, path: string): void {
    const ofdId = this.nextOfdId++;
    this.ofds.set(ofdId, { path, kind: 'tty', refCount: 1 });
    this.fdToOfd.set(fd, ofdId);
  }

  private findLowestFreeFd(): number | null {
    for (let fd = 0; fd < this.softLimit; fd++) {
      if (!this.fdToOfd.has(fd)) {
        return fd;
      }
    }
    return null;
  }

  open(path: string, kind: DescriptorKind = 'file'): number {
    if (typeof path !== 'string' || path.trim().length === 0) {
      throw new Error('path must be a non-empty string');
    }
    if (!VALID_KINDS.has(kind)) {
      throw new Error(`unsupported descriptor kind: ${String(kind)}`);
    }

    const fd = this.findLowestFreeFd();
    if (fd === null) {
      throw new Error(`EMFILE: too many open files (softLimit=${this.softLimit})`);
    }

    const ofdId = this.nextOfdId++;
    this.ofds.set(ofdId, { path, kind, refCount: 1 });
    this.fdToOfd.set(fd, ofdId);
    return fd;
  }

  dup(oldFd: number): number {
    assertValidInt(oldFd, 'oldFd');
    const ofdId = this.fdToOfd.get(oldFd);
    if (ofdId === undefined) {
      throw new Error(`EBADF: bad file descriptor ${oldFd}`);
    }

    const newFd = this.findLowestFreeFd();
    if (newFd === null) {
      throw new Error(`EMFILE: too many open files (softLimit=${this.softLimit})`);
    }

    const ofd = this.ofds.get(ofdId)!;
    ofd.refCount += 1;
    this.fdToOfd.set(newFd, ofdId);
    return newFd;
  }

  close(fd: number): CloseResult {
    assertValidInt(fd, 'fd');
    const ofdId = this.fdToOfd.get(fd);
    if (ofdId === undefined) {
      throw new Error(`EBADF: bad file descriptor ${fd}`);
    }

    this.fdToOfd.delete(fd);
    const ofd = this.ofds.get(ofdId)!;
    ofd.refCount -= 1;

    let underlyingReleased = false;
    if (ofd.refCount === 0) {
      this.ofds.delete(ofdId);
      underlyingReleased = true;
    }

    return { closedFd: fd, underlyingReleased };
  }

  setSoftLimit(newLimit: number): void {
    assertValidInt(newLimit, 'newLimit');
    if (newLimit < 3 || newLimit > this.hardLimit) {
      throw new Error(`newLimit must be between 3 and hardLimit (${this.hardLimit})`);
    }
    this.softLimit = newLimit;
  }

  stats(): FdTableStats {
    return {
      softLimit: this.softLimit,
      hardLimit: this.hardLimit,
      openFdCount: this.fdToOfd.size,
      activeOfdCount: this.ofds.size,
      lowestFreeFd: this.findLowestFreeFd(),
    };
  }
}
