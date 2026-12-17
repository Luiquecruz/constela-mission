Implement two functions modeling dynamic array amortized write costs and the accounting method in TypeScript:

1. `simulateAmortizedAppends(appendCount: number, initialCapacity = 1, growthFactor = 2): AmortizedSummary`
   - Simulates appending `appendCount` items starting from `size = 0` and `capacity = initialCapacity`.
   - On each append:
     - If `size === capacity`, grow `capacity = Math.max(capacity + 1, Math.floor(capacity * growthFactor))`, increment `resizeCount`, and charge `stepCost = size + 1` writes (`size` copied elements plus `1` new write).
     - Otherwise, charge `stepCost = 1` write.
     - Increment `size`, add `stepCost` to `totalWrites`, and update `maxSingleAppendCost`.
   - Returns `{ finalSize, finalCapacity, totalWrites, resizeCount, maxSingleAppendCost, amortizedCost }`, where `amortizedCost` is `0` when `appendCount === 0` or `totalWrites / appendCount` otherwise.
   - Rejects non-safe-integer or negative `appendCount` (upper bound `1_000_000`), invalid `initialCapacity` (`1 .. 1_000_000`), or non-finite `growthFactor <= 1`.

2. `accountingBalance(appendCount: number, creditPerAppend: number, initialCapacity = 1): AccountingResult`
   - Simulates capacity doubling (`growthFactor = 2`) starting with `balance = 0` and `minBalance = 0`.
   - On each append, updates `balance += creditPerAppend - stepCost` and tracks the minimum `balance` seen.
   - Returns `{ minBalance, finalBalance, isSufficient }`, where `isSufficient` is `minBalance >= 0`.
   - Rejects invalid counts/capacities or non-finite / negative `creditPerAppend`.
