export interface LayoutConfig {
  recordCount: number;
  hotFieldBytes: number;
  coldFieldsBytes: number;
  lineSizeBytes: number;
  l1HitNs: number;
  ramLatencyNs: number;
}

export interface LayoutMetrics {
  accesses: number;
  lineTransfers: number;
  coalescedHits: number;
  bytesTransferred: number;
  usefulBytes: number;
  cacheUtilization: number;
  totalLatencyNs: number;
  amatNs: number;
}

export interface LayoutComparison {
  aos: LayoutMetrics;
  soa: LayoutMetrics;
  lineReductionRatio: number;
  latencySpeedupRatio: number;
}

const MAX_RECORDS = 100_000;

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

function simulateLayout(
  recordCount: number,
  hotFieldBytes: number,
  stride: number,
  lineSizeBytes: number,
  l1HitNs: number,
  ramLatencyNs: number,
): LayoutMetrics {
  let lineTransfers = 0;
  let coalescedHits = 0;
  let prevLine: number | null = null;

  for (let i = 0; i < recordCount; i++) {
    const line = Math.floor((i * stride) / lineSizeBytes);
    if (prevLine === null || line !== prevLine) {
      lineTransfers++;
      prevLine = line;
    } else {
      coalescedHits++;
    }
  }

  const bytesTransferred = lineTransfers * lineSizeBytes;
  const usefulBytes = recordCount * hotFieldBytes;
  const cacheUtilization = bytesTransferred === 0 ? 0 : usefulBytes / bytesTransferred;
  const totalLatencyNs = recordCount * l1HitNs + lineTransfers * ramLatencyNs;
  const amatNs = recordCount === 0 ? 0 : totalLatencyNs / recordCount;

  return {
    accesses: recordCount,
    lineTransfers,
    coalescedHits,
    bytesTransferred,
    usefulBytes,
    cacheUtilization,
    totalLatencyNs,
    amatNs,
  };
}

export function compareAosVsSoa(config: LayoutConfig): LayoutComparison {
  if (!config || typeof config !== 'object') {
    throw new Error('config must be an object');
  }
  const { recordCount, hotFieldBytes, coldFieldsBytes, lineSizeBytes, l1HitNs, ramLatencyNs } = config;

  assertPowerOfTwo(lineSizeBytes);
  if (!Number.isSafeInteger(recordCount) || recordCount < 0 || recordCount > MAX_RECORDS) {
    throw new Error('recordCount must be an integer between 0 and 100,000');
  }
  if (!Number.isSafeInteger(hotFieldBytes) || hotFieldBytes < 1 || hotFieldBytes > lineSizeBytes) {
    throw new Error('hotFieldBytes must be an integer between 1 and lineSizeBytes');
  }
  if (!Number.isSafeInteger(coldFieldsBytes) || coldFieldsBytes < 0) {
    throw new Error('coldFieldsBytes must be a non-negative safe integer');
  }
  const aosStride = hotFieldBytes + coldFieldsBytes;
  if (!Number.isSafeInteger(recordCount * aosStride)) {
    throw new Error('total AoS byte span exceeds MAX_SAFE_INTEGER');
  }
  if (typeof l1HitNs !== 'number' || !Number.isFinite(l1HitNs) || l1HitNs <= 0) {
    throw new Error('l1HitNs must be a positive finite number');
  }
  if (typeof ramLatencyNs !== 'number' || !Number.isFinite(ramLatencyNs) || ramLatencyNs < 0) {
    throw new Error('ramLatencyNs must be a non-negative finite number');
  }

  const aos = simulateLayout(recordCount, hotFieldBytes, aosStride, lineSizeBytes, l1HitNs, ramLatencyNs);
  const soa = simulateLayout(recordCount, hotFieldBytes, hotFieldBytes, lineSizeBytes, l1HitNs, ramLatencyNs);

  return {
    aos,
    soa,
    lineReductionRatio: soa.lineTransfers === 0 ? 1 : aos.lineTransfers / soa.lineTransfers,
    latencySpeedupRatio: soa.totalLatencyNs === 0 ? 1 : aos.totalLatencyNs / soa.totalLatencyNs,
  };
}
