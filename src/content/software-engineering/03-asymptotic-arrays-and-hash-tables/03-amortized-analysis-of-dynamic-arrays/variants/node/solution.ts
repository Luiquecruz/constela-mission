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

const MAX_LIMIT = 1_000_000;

function validateSimulationArgs(appendCount: number, initialCapacity: number, growthFactor: number): void {
  if (!Number.isSafeInteger(appendCount) || appendCount < 0 || appendCount > MAX_LIMIT) {
    throw new Error('appendCount must be an integer between 0 and 1,000,000');
  }
  if (!Number.isSafeInteger(initialCapacity) || initialCapacity < 1 || initialCapacity > MAX_LIMIT) {
    throw new Error('initialCapacity must be an integer between 1 and 1,000,000');
  }
  if (typeof growthFactor !== 'number' || !Number.isFinite(growthFactor) || growthFactor <= 1) {
    throw new Error('growthFactor must be a finite number greater than 1');
  }
}

export function simulateAmortizedAppends(
  appendCount: number,
  initialCapacity = 1,
  growthFactor = 2,
): AmortizedSummary {
  validateSimulationArgs(appendCount, initialCapacity, growthFactor);

  let size = 0;
  let capacity = initialCapacity;
  let totalWrites = 0;
  let resizeCount = 0;
  let maxSingleAppendCost = 0;

  for (let i = 0; i < appendCount; i++) {
    let stepCost = 1;
    if (size === capacity) {
      capacity = Math.max(capacity + 1, Math.floor(capacity * growthFactor));
      stepCost = size + 1;
      resizeCount++;
    }
    size++;
    totalWrites += stepCost;
    if (stepCost > maxSingleAppendCost) {
      maxSingleAppendCost = stepCost;
    }
  }

  return {
    finalSize: size,
    finalCapacity: capacity,
    totalWrites,
    resizeCount,
    maxSingleAppendCost,
    amortizedCost: appendCount === 0 ? 0 : totalWrites / appendCount,
  };
}

export function accountingBalance(
  appendCount: number,
  creditPerAppend: number,
  initialCapacity = 1,
): AccountingResult {
  validateSimulationArgs(appendCount, initialCapacity, 2);
  if (typeof creditPerAppend !== 'number' || !Number.isFinite(creditPerAppend) || creditPerAppend < 0) {
    throw new Error('creditPerAppend must be a non-negative finite number');
  }

  let size = 0;
  let capacity = initialCapacity;
  let balance = 0;
  let minBalance = 0;

  for (let i = 0; i < appendCount; i++) {
    let stepCost = 1;
    if (size === capacity) {
      capacity *= 2;
      stepCost = size + 1;
    }
    size++;
    balance += creditPerAppend - stepCost;
    if (balance < minBalance) {
      minBalance = balance;
    }
  }

  return {
    minBalance,
    finalBalance: balance,
    isSufficient: minBalance >= 0,
  };
}
