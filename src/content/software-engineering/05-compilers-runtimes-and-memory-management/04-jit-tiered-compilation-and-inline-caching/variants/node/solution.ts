export type ExecutionTier = 'interpreter' | 'baseline' | 'optimized';
export type IcState = 'uninitialized' | 'monomorphic' | 'polymorphic' | 'megamorphic';

export interface JitConfig {
  baselineThreshold: number;
  optimizeThreshold: number;
  maxPolymorphicShapes: number;
  interpreterCostNs: number;
  baselineCostNs: number;
  optimizedCostNs: number;
  icHitPenaltyNs: number;
  polyPenaltyNs: number;
  megaPenaltyNs: number;
  deoptPenaltyNs: number;
}

export interface CallEvent {
  shape: string;
  isNumericType: boolean;
}

export interface JitSimulationResult {
  finalTier: ExecutionTier;
  icState: IcState;
  uniqueShapeCount: number;
  totalCalls: number;
  baselineCompiles: number;
  optimizedCompiles: number;
  deoptCount: number;
  totalCostNs: number;
}

function assertPositiveFinite(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be a finite number > 0`);
  }
  return value;
}

function assertNonNegativeFinite(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error(`${label} must be a finite number >= 0`);
  }
  return value;
}

export function simulateJitAndIc(config: JitConfig, events: CallEvent[]): JitSimulationResult {
  if (!config || typeof config !== 'object') {
    throw new Error('config must be an object');
  }
  if (!Array.isArray(events)) {
    throw new Error('events must be an array');
  }

  const {
    baselineThreshold,
    optimizeThreshold,
    maxPolymorphicShapes,
  } = config;
  if (!Number.isSafeInteger(baselineThreshold) || baselineThreshold < 1) {
    throw new Error('baselineThreshold must be an integer >= 1');
  }
  if (!Number.isSafeInteger(optimizeThreshold) || optimizeThreshold <= baselineThreshold) {
    throw new Error('optimizeThreshold must be an integer > baselineThreshold');
  }
  if (!Number.isSafeInteger(maxPolymorphicShapes) || maxPolymorphicShapes < 1 || maxPolymorphicShapes > 8) {
    throw new Error('maxPolymorphicShapes must be an integer between 1 and 8');
  }

  const interpreterCostNs = assertPositiveFinite(config.interpreterCostNs, 'interpreterCostNs');
  const baselineCostNs = assertPositiveFinite(config.baselineCostNs, 'baselineCostNs');
  const optimizedCostNs = assertPositiveFinite(config.optimizedCostNs, 'optimizedCostNs');
  const icHitPenaltyNs = assertNonNegativeFinite(config.icHitPenaltyNs, 'icHitPenaltyNs');
  const polyPenaltyNs = assertNonNegativeFinite(config.polyPenaltyNs, 'polyPenaltyNs');
  const megaPenaltyNs = assertNonNegativeFinite(config.megaPenaltyNs, 'megaPenaltyNs');
  const deoptPenaltyNs = assertNonNegativeFinite(config.deoptPenaltyNs, 'deoptPenaltyNs');

  let tier: ExecutionTier = 'interpreter';
  let icState: IcState = 'uninitialized';
  const shapes = new Set<string>();
  let hotness = 0;
  let speculatedNumeric: boolean | null = null;
  let baselineCompiles = 0;
  let optimizedCompiles = 0;
  let deoptCount = 0;
  let totalCostNs = 0;

  for (const event of events) {
    if (!event || typeof event !== 'object') {
      throw new Error('event must be an object');
    }
    if (typeof event.shape !== 'string' || event.shape.trim().length === 0) {
      throw new Error('event.shape must be a non-empty string');
    }
    if (typeof event.isNumericType !== 'boolean') {
      throw new Error('event.isNumericType must be a boolean');
    }

    let icCost = 0;
    if (icState === 'megamorphic') {
      shapes.add(event.shape);
      icCost = megaPenaltyNs;
    } else if (shapes.has(event.shape)) {
      icCost = icState === 'monomorphic' ? icHitPenaltyNs : polyPenaltyNs;
    } else {
      shapes.add(event.shape);
      icCost = megaPenaltyNs;
      if (shapes.size === 1) {
        icState = 'monomorphic';
      } else if (shapes.size <= maxPolymorphicShapes) {
        icState = 'polymorphic';
      } else {
        icState = 'megamorphic';
      }
    }

    let tierCost = 0;
    if (tier === 'optimized' && event.isNumericType !== speculatedNumeric) {
      deoptCount++;
      tier = 'interpreter';
      hotness = 0;
      speculatedNumeric = null;
      tierCost = deoptPenaltyNs + interpreterCostNs;
    } else {
      tierCost =
        tier === 'interpreter'
          ? interpreterCostNs
          : tier === 'baseline'
            ? baselineCostNs
            : optimizedCostNs;
      hotness++;
      if (tier === 'interpreter' && hotness >= baselineThreshold) {
        tier = 'baseline';
        baselineCompiles++;
      } else if (tier === 'baseline' && hotness >= optimizeThreshold) {
        tier = 'optimized';
        optimizedCompiles++;
        speculatedNumeric = event.isNumericType;
      }
    }

    totalCostNs += tierCost + icCost;
  }

  return {
    finalTier: tier,
    icState,
    uniqueShapeCount: shapes.size,
    totalCalls: events.length,
    baselineCompiles,
    optimizedCompiles,
    deoptCount,
    totalCostNs,
  };
}
