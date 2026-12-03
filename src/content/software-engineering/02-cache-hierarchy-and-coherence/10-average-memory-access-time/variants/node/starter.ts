export interface CacheLevel {
  name: string;
  hitTimeNs: number;
  missRate: number;
}

export interface LatencyContribution {
  name: string;
  contributionNs: number;
}

export interface AmatReport {
  amatNs: number;
  breakdown: LatencyContribution[];
}

export function computeAmat(levels: CacheLevel[], ramLatencyNs: number): AmatReport {
  // TODO: validate inputs and compute cumulative AMAT and per-tier latency breakdown
  void levels;
  void ramLatencyNs;
  return { amatNs: 0, breakdown: [] };
}
