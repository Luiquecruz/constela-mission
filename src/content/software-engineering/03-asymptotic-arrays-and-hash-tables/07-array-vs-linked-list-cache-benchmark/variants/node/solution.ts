export interface TraversalConfig {
  itemCount: number;
  arrayElementBytes: number;
  linkedNodeAddresses: number[];
  lineSizeBytes: number;
  l1HitNs: number;
  ramLatencyNs: number;
}

export interface LocalityMetrics {
  accesses: number;
  lineTransfers: number;
  coalescedHits: number;
  totalLatencyNs: number;
  amatNs: number;
}

export interface LocalityComparison {
  arrayResult: LocalityMetrics;
  linkedListResult: LocalityMetrics;
  speedupRatio: number;
}

const MAX_ITEMS = 100_000;

function assertPowerOfTwo(value: number): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error('lineSizeBytes must be a positive safe integer');
  }
  let v = value;
  while (v > 1) {
    if (v % 2 !== 0) {
      throw new Error('lineSizeBytes must be a power of two');
    }
    v /= 2;
  }
}

function measureStream(
  accesses: number,
  addressAt: (index: number) => number,
  lineSizeBytes: number,
  l1HitNs: number,
  ramLatencyNs: number,
): LocalityMetrics {
  let lineTransfers = 0;
  let coalescedHits = 0;
  let prevLine: number | null = null;

  for (let i = 0; i < accesses; i++) {
    const line = Math.floor(addressAt(i) / lineSizeBytes);
    if (prevLine === null || line !== prevLine) {
      lineTransfers++;
      prevLine = line;
    } else {
      coalescedHits++;
    }
  }

  const totalLatencyNs = accesses * l1HitNs + lineTransfers * ramLatencyNs;
  return {
    accesses,
    lineTransfers,
    coalescedHits,
    totalLatencyNs,
    amatNs: accesses === 0 ? 0 : totalLatencyNs / accesses,
  };
}

export function compareTraversalLocality(config: TraversalConfig): LocalityComparison {
  if (!config || typeof config !== 'object') {
    throw new Error('config must be an object');
  }
  const { itemCount, arrayElementBytes, linkedNodeAddresses, lineSizeBytes, l1HitNs, ramLatencyNs } = config;

  if (!Number.isSafeInteger(itemCount) || itemCount < 0 || itemCount > MAX_ITEMS) {
    throw new Error('itemCount must be an integer between 0 and 100,000');
  }
  if (!Number.isSafeInteger(arrayElementBytes) || arrayElementBytes < 1) {
    throw new Error('arrayElementBytes must be a positive safe integer');
  }
  if (!Number.isSafeInteger(itemCount * arrayElementBytes)) {
    throw new Error('array span exceeds MAX_SAFE_INTEGER');
  }
  assertPowerOfTwo(lineSizeBytes);
  if (typeof l1HitNs !== 'number' || !Number.isFinite(l1HitNs) || l1HitNs <= 0) {
    throw new Error('l1HitNs must be a positive finite number');
  }
  if (typeof ramLatencyNs !== 'number' || !Number.isFinite(ramLatencyNs) || ramLatencyNs < 0) {
    throw new Error('ramLatencyNs must be a non-negative finite number');
  }
  if (!Array.isArray(linkedNodeAddresses) || linkedNodeAddresses.length !== itemCount) {
    throw new Error('linkedNodeAddresses must have length equal to itemCount');
  }
  for (let i = 0; i < itemCount; i++) {
    if (!(i in linkedNodeAddresses)) {
      throw new Error('linkedNodeAddresses must not be sparse');
    }
    const addr = linkedNodeAddresses[i];
    if (!Number.isSafeInteger(addr) || addr < 0) {
      throw new Error('every linked node address must be a non-negative safe integer');
    }
  }

  const arrayResult = measureStream(itemCount, (i) => i * arrayElementBytes, lineSizeBytes, l1HitNs, ramLatencyNs);
  const linkedListResult = measureStream(itemCount, (i) => linkedNodeAddresses[i], lineSizeBytes, l1HitNs, ramLatencyNs);
  const speedupRatio =
    arrayResult.totalLatencyNs === 0 ? 1 : linkedListResult.totalLatencyNs / arrayResult.totalLatencyNs;

  return {
    arrayResult,
    linkedListResult,
    speedupRatio,
  };
}
