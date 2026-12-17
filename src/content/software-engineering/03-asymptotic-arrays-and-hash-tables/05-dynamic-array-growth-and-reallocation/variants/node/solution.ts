export interface GrowthPolicyMetrics {
  growthFactor: number;
  finalCapacity: number;
  totalCopiedElements: number;
  resizeCount: number;
  wastedSlots: number;
  wastedRatio: number;
}

export interface PreallocationPlan {
  resizeCount: number;
  totalCopiedElements: number;
  finalCapacity: number;
}

const MAX_LIMIT = 1_000_000;

function simulateSinglePolicy(
  targetSize: number,
  initialCapacity: number,
  growthFactor: number,
): GrowthPolicyMetrics {
  if (!Number.isSafeInteger(targetSize) || targetSize < 0 || targetSize > MAX_LIMIT) {
    throw new Error('targetSize must be an integer between 0 and 1,000,000');
  }
  if (!Number.isSafeInteger(initialCapacity) || initialCapacity < 1 || initialCapacity > MAX_LIMIT) {
    throw new Error('initialCapacity must be an integer between 1 and 1,000,000');
  }
  if (typeof growthFactor !== 'number' || !Number.isFinite(growthFactor) || growthFactor <= 1) {
    throw new Error('growthFactor must be a finite number greater than 1');
  }

  let size = 0;
  let capacity = initialCapacity;
  let totalCopiedElements = 0;
  let resizeCount = 0;

  for (let i = 0; i < targetSize; i++) {
    if (size === capacity) {
      capacity = Math.max(capacity + 1, Math.floor(capacity * growthFactor));
      totalCopiedElements += size;
      resizeCount++;
    }
    size++;
  }

  const wastedSlots = capacity - targetSize;
  return {
    growthFactor,
    finalCapacity: capacity,
    totalCopiedElements,
    resizeCount,
    wastedSlots,
    wastedRatio: capacity === 0 ? 0 : wastedSlots / capacity,
  };
}

export function compareGrowthPolicies(
  targetSize: number,
  initialCapacity = 1,
  policies: number[] = [1.5, 2],
): GrowthPolicyMetrics[] {
  if (!Array.isArray(policies) || policies.length === 0) {
    throw new Error('policies must be a non-empty array');
  }

  const results: GrowthPolicyMetrics[] = [];
  for (let i = 0; i < policies.length; i++) {
    if (!(i in policies)) {
      throw new Error('policies must not contain sparse holes');
    }
    results.push(simulateSinglePolicy(targetSize, initialCapacity, policies[i]));
  }
  return results;
}

export function planPreallocatedGrowth(
  targetSize: number,
  preallocatedCapacity: number,
  growthFactor = 2,
): PreallocationPlan {
  const result = simulateSinglePolicy(targetSize, preallocatedCapacity, growthFactor);
  return {
    resizeCount: result.resizeCount,
    totalCopiedElements: result.totalCopiedElements,
    finalCapacity: result.finalCapacity,
  };
}
