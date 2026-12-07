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

export function compareGrowthPolicies(
  targetSize: number,
  initialCapacity = 1,
  policies: number[] = [1.5, 2],
): GrowthPolicyMetrics[] {
  // TODO: validate inputs, simulate each growth policy without stalling small capacities, and return metrics
  void targetSize;
  void initialCapacity;
  void policies;
  return [];
}

export function planPreallocatedGrowth(
  targetSize: number,
  preallocatedCapacity: number,
  growthFactor = 2,
): PreallocationPlan {
  // TODO: simulate growth starting from preallocatedCapacity
  void targetSize;
  void preallocatedCapacity;
  void growthFactor;
  return { resizeCount: 0, totalCopiedElements: 0, finalCapacity: 0 };
}
