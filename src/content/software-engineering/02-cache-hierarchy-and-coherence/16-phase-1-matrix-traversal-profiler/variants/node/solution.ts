export interface MatrixSpec {
  rows: number;
  cols: number;
  elementBytes: number;
}

export interface CacheProfileConfig {
  cacheSizeBytes: number;
  lineSizeBytes: number;
  ways: number;
  l1HitNs: number;
  ramLatencyNs: number;
}

export interface TraversalMetrics {
  accesses: number;
  hits: number;
  misses: number;
  hitRate: number;
  totalLatencyNs: number;
  amatNs: number;
}

export interface MatrixProfileReport {
  rowMajor: TraversalMetrics;
  colMajor: TraversalMetrics;
  speedupRatio: number;
}

function isPowerOfTwo(value: number): boolean {
  if (!Number.isSafeInteger(value) || value < 1) {
    return false;
  }
  let current = value;
  while (current > 1) {
    if (current % 2 !== 0) {
      return false;
    }
    current /= 2;
  }
  return true;
}

function simulateAddresses(
  addresses: number[],
  setCount: number,
  cache: CacheProfileConfig,
): TraversalMetrics {
  const sets = new Map<number, number[]>();
  let hits = 0;
  let misses = 0;

  for (const addr of addresses) {
    const lineIndex = Math.floor(addr / cache.lineSizeBytes);
    const setIndex = lineIndex % setCount;
    const tag = Math.floor(lineIndex / setCount);
    let bucket = sets.get(setIndex);
    if (!bucket) {
      bucket = [];
      sets.set(setIndex, bucket);
    }
    const found = bucket.indexOf(tag);
    if (found !== -1) {
      hits++;
      bucket.splice(found, 1);
      bucket.push(tag);
    } else {
      misses++;
      if (bucket.length === cache.ways) {
        bucket.shift();
      }
      bucket.push(tag);
    }
  }

  const accesses = addresses.length;
  const totalLatencyNs = accesses * cache.l1HitNs + misses * cache.ramLatencyNs;
  return {
    accesses,
    hits,
    misses,
    hitRate: hits / accesses,
    totalLatencyNs,
    amatNs: totalLatencyNs / accesses,
  };
}

export function profileMatrixTraversal(
  matrix: MatrixSpec,
  cache: CacheProfileConfig,
): MatrixProfileReport {
  if (!matrix || typeof matrix !== 'object') {
    throw new Error('matrix must be an object');
  }
  if (!cache || typeof cache !== 'object') {
    throw new Error('cache must be an object');
  }
  const { rows, cols, elementBytes } = matrix;
  if (
    !Number.isSafeInteger(rows) || rows < 1 ||
    !Number.isSafeInteger(cols) || cols < 1 ||
    !Number.isSafeInteger(elementBytes) || elementBytes < 1
  ) {
    throw new Error('rows, cols, and elementBytes must be positive safe integers');
  }
  const elements = rows * cols;
  if (!Number.isSafeInteger(elements) || elements > 100_000) {
    throw new Error('matrix elements must not exceed 100,000');
  }
  if (!Number.isSafeInteger(elements * elementBytes)) {
    throw new Error('matrix byte size exceeds MAX_SAFE_INTEGER');
  }

  if (!isPowerOfTwo(cache.cacheSizeBytes) || !isPowerOfTwo(cache.lineSizeBytes) || !isPowerOfTwo(cache.ways)) {
    throw new Error('cacheSizeBytes, lineSizeBytes, and ways must be positive powers of two');
  }
  const setBytes = cache.lineSizeBytes * cache.ways;
  if (!Number.isSafeInteger(setBytes) || cache.cacheSizeBytes < setBytes) {
    throw new Error('cacheSizeBytes must be at least lineSizeBytes * ways');
  }
  if (
    typeof cache.l1HitNs !== 'number' || !Number.isFinite(cache.l1HitNs) || cache.l1HitNs < 0 ||
    typeof cache.ramLatencyNs !== 'number' || !Number.isFinite(cache.ramLatencyNs) || cache.ramLatencyNs < 0
  ) {
    throw new Error('l1HitNs and ramLatencyNs must be finite non-negative numbers');
  }

  const setCount = cache.cacheSizeBytes / setBytes;
  const rowAddresses: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      rowAddresses.push((r * cols + c) * elementBytes);
    }
  }
  const colAddresses: number[] = [];
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      colAddresses.push((r * cols + c) * elementBytes);
    }
  }

  const rowMajor = simulateAddresses(rowAddresses, setCount, cache);
  const colMajor = simulateAddresses(colAddresses, setCount, cache);
  const speedupRatio = rowMajor.totalLatencyNs === 0 ? 1 : colMajor.totalLatencyNs / rowMajor.totalLatencyNs;

  return { rowMajor, colMajor, speedupRatio };
}
