export interface TransferSummary {
  totalAccesses: number;
  lineTransfers: number;
  coalescedHits: number;
}

function assertLineSize(lineSizeBytes: number): void {
  if (!Number.isSafeInteger(lineSizeBytes) || lineSizeBytes < 1) {
    throw new Error('lineSizeBytes must be a positive safe integer');
  }
  let value = lineSizeBytes;
  while (value > 1) {
    if (value % 2 !== 0) {
      throw new Error('lineSizeBytes must be a power of two');
    }
    value /= 2;
  }
}

function assertAddress(byteAddress: number): void {
  if (!Number.isSafeInteger(byteAddress) || byteAddress < 0) {
    throw new Error('byteAddress must be a non-negative safe integer');
  }
}

export function cacheLineIndex(byteAddress: number, lineSizeBytes = 64): number {
  assertAddress(byteAddress);
  assertLineSize(lineSizeBytes);
  return Math.floor(byteAddress / lineSizeBytes);
}

export function countLineTransfers(addresses: number[], lineSizeBytes = 64): TransferSummary {
  assertLineSize(lineSizeBytes);
  if (!Array.isArray(addresses)) {
    throw new Error('addresses must be an array');
  }

  let lineTransfers = 0;
  let coalescedHits = 0;
  let prevLine: number | null = null;

  for (let i = 0; i < addresses.length; i++) {
    if (!(i in addresses)) {
      throw new Error('addresses must not be sparse');
    }
    const line = cacheLineIndex(addresses[i], lineSizeBytes);
    if (prevLine === null || line !== prevLine) {
      lineTransfers++;
      prevLine = line;
    } else {
      coalescedHits++;
    }
  }

  return {
    totalAccesses: addresses.length,
    lineTransfers,
    coalescedHits,
  };
}

export function measureSpanLines(startAddress: number, byteLength: number, lineSizeBytes = 64): number {
  assertAddress(startAddress);
  assertLineSize(lineSizeBytes);
  if (!Number.isSafeInteger(byteLength) || byteLength < 0) {
    throw new Error('byteLength must be a non-negative safe integer');
  }
  if (byteLength === 0) {
    return 0;
  }
  const exclusiveEnd = startAddress + byteLength;
  if (!Number.isSafeInteger(exclusiveEnd)) {
    throw new Error('address span exceeds MAX_SAFE_INTEGER');
  }
  const firstLine = cacheLineIndex(startAddress, lineSizeBytes);
  const lastLine = cacheLineIndex(exclusiveEnd - 1, lineSizeBytes);
  return lastLine - firstLine + 1;
}
