export type PredictorMode = 'always-taken' | 'always-not-taken' | 'two-bit';

export interface BranchSimulationResult {
  totalBranches: number;
  mispredictions: number;
  penaltyCycles: number;
  accuracy: number;
}

const VALID_MODES = new Set<PredictorMode>(['always-taken', 'always-not-taken', 'two-bit']);

export function simulateBranchPredictor(
  outcomes: boolean[],
  mode: PredictorMode,
  penaltyCycles: number,
): BranchSimulationResult {
  if (!Array.isArray(outcomes)) {
    throw new TypeError('outcomes must be an array of booleans');
  }
  for (let i = 0; i < outcomes.length; i += 1) {
    if (typeof outcomes[i] !== 'boolean') {
      throw new TypeError('outcomes must contain only booleans without sparse holes');
    }
  }
  if (!VALID_MODES.has(mode)) {
    throw new RangeError(`unknown predictor mode: ${String(mode)}`);
  }
  if (!Number.isSafeInteger(penaltyCycles) || penaltyCycles < 0) {
    throw new RangeError(`penaltyCycles must be a non-negative safe integer, got ${penaltyCycles}`);
  }

  let mispredictions = 0;
  let state = 1;

  for (const actual of outcomes) {
    const predicted =
      mode === 'always-taken'
        ? true
        : mode === 'always-not-taken'
          ? false
          : state >= 2;
    if (predicted !== actual) {
      mispredictions += 1;
    }
    if (mode === 'two-bit') {
      state = actual ? Math.min(3, state + 1) : Math.max(0, state - 1);
    }
  }

  const totalBranches = outcomes.length;
  const totalPenalty = mispredictions * penaltyCycles;
  if (!Number.isSafeInteger(totalPenalty)) {
    throw new RangeError(`total penalty cycles (${totalPenalty}) exceeds safe integer precision`);
  }
  const accuracy = totalBranches === 0 ? 1 : (totalBranches - mispredictions) / totalBranches;

  return {
    totalBranches,
    mispredictions,
    penaltyCycles: totalPenalty,
    accuracy,
  };
}

console.log(simulateBranchPredictor([true, true, true, false, true], 'two-bit', 4));
