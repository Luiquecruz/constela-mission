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

export class FileDescriptorTable {
  constructor(softLimit: number, hardLimit: number) {
    throw new Error('TODO: implement FileDescriptorTable');
  }

  open(path: string, kind: DescriptorKind = 'file'): number {
    throw new Error('TODO: implement open');
  }

  dup(oldFd: number): number {
    throw new Error('TODO: implement dup');
  }

  close(fd: number): CloseResult {
    throw new Error('TODO: implement close');
  }

  setSoftLimit(newLimit: number): void {
    throw new Error('TODO: implement setSoftLimit');
  }

  stats(): FdTableStats {
    throw new Error('TODO: implement stats');
  }
}
