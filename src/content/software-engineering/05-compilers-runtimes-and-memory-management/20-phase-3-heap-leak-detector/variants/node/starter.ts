export interface TrafficNode {
  id: string;
  tag: string;
  sizeBytes: number;
  refs: string[];
}

export interface TrafficSnapshot {
  tick: number;
  roots: string[];
  nodes: TrafficNode[];
}

export interface LeakDetectorConfig {
  minGrowthTicks: number;
  minNetGrowthBytes: number;
  minRetainedSlopeBytesPerTick: number;
}

export interface SuspectTagReport {
  tag: string;
  initialBytes: number;
  finalBytes: number;
  netGrowthBytes: number;
  growthTicks: number;
  slopeBytesPerTick: number;
}

export interface RetainerReport {
  id: string;
  tag: string;
  finalShallowBytes: number;
  finalRetainedBytes: number;
  retainedGrowthBytes: number;
}

export interface LeakDetectionReport {
  leakDetected: boolean;
  netHeapGrowthBytes: number;
  heapSlopeBytesPerTick: number;
  consecutiveGrowthTicks: number;
  suspectTags: SuspectTagReport[];
  topRetainers: RetainerReport[];
}

export function analyzeMemoryTraffic(
  _snapshots: TrafficSnapshot[],
  _config: LeakDetectorConfig,
): LeakDetectionReport {
  throw new Error('Not implemented');
}
