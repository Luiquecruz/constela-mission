export interface AmortizedSummary {
  finalSize: number;
  finalCapacity: number;
  totalWrites: number;
  resizeCount: number;
  maxSingleAppendCost: number;
  amortizedCost: number;
}

export interface AccountingResult {
  minBalance: number;
  finalBalance: number;
  isSufficient: boolean;
}

export function simulateAmortizedAppends(
  appendCount: number,
  initialCapacity = 1,
  growthFactor = 2,
): AmortizedSummary {
  // TODO: validate inputs, simulate geometric growth with copy costs, and return summary metrics
  void appendCount;
  void initialCapacity;
  void growthFactor;
  return {
    finalSize: 0,
    finalCapacity: 0,
    totalWrites: 0,
    resizeCount: 0,
    maxSingleAppendCost: 0,
    amortizedCost: 0,
  };
}

export function accountingBalance(
  appendCount: number,
  creditPerAppend: number,
  initialCapacity = 1,
): AccountingResult {
  // TODO: track running synthetic credit balance under doubling resizes and check minBalance >= 0
  void appendCount;
  void creditPerAppend;
  void initialCapacity;
  return {
    minBalance: -1,
    finalBalance: -1,
    isSufficient: false,
  };
}
