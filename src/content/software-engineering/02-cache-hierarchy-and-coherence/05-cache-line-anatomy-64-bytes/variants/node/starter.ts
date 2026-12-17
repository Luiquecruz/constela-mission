export interface TransferSummary {
  totalAccesses: number;
  lineTransfers: number;
  coalescedHits: number;
}

export function cacheLineIndex(byteAddress: number, lineSizeBytes = 64): number {
  // TODO: validate byteAddress and power-of-two lineSizeBytes, then return the aligned line index
  void byteAddress;
  void lineSizeBytes;
  return 0;
}

export function countLineTransfers(addresses: number[], lineSizeBytes = 64): TransferSummary {
  // TODO: validate inputs (including sparse arrays) and count transfers vs coalesced hits
  void addresses;
  void lineSizeBytes;
  return { totalAccesses: 0, lineTransfers: 0, coalescedHits: 0 };
}

export function measureSpanLines(startAddress: number, byteLength: number, lineSizeBytes = 64): number {
  // TODO: return how many aligned cache lines [startAddress, startAddress + byteLength) touches
  void startAddress;
  void byteLength;
  void lineSizeBytes;
  return 0;
}
