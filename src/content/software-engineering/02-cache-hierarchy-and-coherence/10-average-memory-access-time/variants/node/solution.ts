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
  if (!Array.isArray(levels) || levels.length === 0) {
    throw new Error('levels must be a non-empty array');
  }
  if (typeof ramLatencyNs !== 'number' || !Number.isFinite(ramLatencyNs) || ramLatencyNs < 0) {
    throw new Error('ramLatencyNs must be a finite non-negative number');
  }

  let reach = 1;
  let amatNs = 0;
  const breakdown: LatencyContribution[] = [];

  for (let i = 0; i < levels.length; i++) {
    if (!(i in levels)) {
      throw new Error('levels must not be sparse');
    }
    const level = levels[i];
    if (!level || typeof level !== 'object') {
      throw new Error('each level must be an object');
    }
    if (typeof level.name !== 'string' || level.name.trim().length === 0) {
      throw new Error('level name must be a non-empty string');
    }
    if (typeof level.hitTimeNs !== 'number' || !Number.isFinite(level.hitTimeNs) || level.hitTimeNs < 0) {
      throw new Error('hitTimeNs must be a finite non-negative number');
    }
    if (typeof level.missRate !== 'number' || !Number.isFinite(level.missRate) || level.missRate < 0 || level.missRate > 1) {
      throw new Error('missRate must be between 0 and 1');
    }

    const contributionNs = reach * level.hitTimeNs;
    breakdown.push({ name: level.name, contributionNs });
    amatNs += contributionNs;
    reach *= level.missRate;
  }

  const ramContribution = reach * ramLatencyNs;
  breakdown.push({ name: 'RAM', contributionNs: ramContribution });
  amatNs += ramContribution;

  return { amatNs, breakdown };
}
