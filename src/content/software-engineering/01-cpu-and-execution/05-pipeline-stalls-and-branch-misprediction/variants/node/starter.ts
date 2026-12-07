export type PredictorMode = 'always-taken' | 'always-not-taken' | 'two-bit';

export interface BranchSimulationResult {
  totalBranches: number;
  mispredictions: number;
  penaltyCycles: number;
  accuracy: number;
}

export function simulateBranchPredictor(
  outcomes: boolean[],
  mode: PredictorMode,
  penaltyCycles: number,
): BranchSimulationResult {
  // TODO: validate mode, non-negative penaltyCycles, and boolean outcomes
  // TODO: implement 'always-taken', 'always-not-taken', and two-bit saturating counter (0..3, init 1)
  void mode;
  void penaltyCycles;
  const totalBranches = outcomes.length;
  return {
    totalBranches,
    mispredictions: 0,
    penaltyCycles: 0,
    accuracy: totalBranches === 0 ? 1 : 1,
  };
}

console.log(simulateBranchPredictor([true, true, true, false, true], 'two-bit', 4));
