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

export function compareTraversalLocality(config: TraversalConfig): LocalityComparison {
  // TODO: validate config, simulate array vs linked-list streaming transfers, and compute AMAT & speedup
  void config;
  const empty: LocalityMetrics = {
    accesses: 0,
    lineTransfers: 0,
    coalescedHits: 0,
    totalLatencyNs: 0,
    amatNs: 0,
  };
  return {
    arrayResult: empty,
    linkedListResult: { ...empty },
    speedupRatio: 0,
  };
}
