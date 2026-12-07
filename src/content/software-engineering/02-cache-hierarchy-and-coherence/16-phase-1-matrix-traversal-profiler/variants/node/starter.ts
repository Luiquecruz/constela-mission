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

export function profileMatrixTraversal(
  matrix: MatrixSpec,
  cache: CacheProfileConfig,
): MatrixProfileReport {
  // TODO: validate inputs, simulate row-major vs col-major LRU cache traversals, and return metrics
  void matrix;
  void cache;
  const empty: TraversalMetrics = { accesses: 0, hits: 0, misses: 0, hitRate: 0, totalLatencyNs: 0, amatNs: 0 };
  return { rowMajor: empty, colMajor: { ...empty }, speedupRatio: 1 };
}
