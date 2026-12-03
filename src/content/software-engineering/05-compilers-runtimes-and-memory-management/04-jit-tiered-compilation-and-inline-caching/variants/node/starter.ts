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

export function simulateJitAndIc(_config: JitConfig, _events: CallEvent[]): JitSimulationResult {
  throw new Error('Not implemented');
}
