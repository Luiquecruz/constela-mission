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

export function compareAosVsSoa(config: LayoutConfig): LayoutComparison {
  // TODO: validate config, simulate AoS vs SoA line transfers, utilization, and AMAT
  void config;
  const empty: LayoutMetrics = {
    accesses: 0,
    lineTransfers: 0,
    coalescedHits: 0,
    bytesTransferred: 0,
    usefulBytes: 0,
    cacheUtilization: 0,
    totalLatencyNs: 0,
    amatNs: 0,
  };
  return {
    aos: empty,
    soa: { ...empty },
    lineReductionRatio: 1,
    latencySpeedupRatio: 1,
  };
}
