Implement `AmortizedAnalysis` and its result records modeling dynamic array amortized write costs and the accounting method in C#:

1. `AmortizedSummary(int FinalSize, int FinalCapacity, long TotalWrites, int ResizeCount, int MaxSingleAppendCost, double AmortizedCost)` and `AmortizedAnalysis.SimulateAmortizedAppends(int appendCount, int initialCapacity = 1, double growthFactor = 2.0)`
   - Simulates appending `appendCount` items starting from `size = 0` and `capacity = initialCapacity`.
   - On overflow (`size == capacity`), computes `capacity = Math.Max(capacity + 1, (int)Math.Floor(capacity * growthFactor))`, increments `resizeCount`, and charges `size + 1` writes (`size` copied items plus `1` new write).
   - Validates `0 <= appendCount <= 1_000_000`, `1 <= initialCapacity <= 1_000_000`, and finite `growthFactor > 1`.

2. `AccountingResult(double MinBalance, double FinalBalance, bool IsSufficient)` and `AmortizedAnalysis.AccountingBalance(int appendCount, double creditPerAppend, int initialCapacity = 1)`
   - Simulates doubling resizes starting with `balance = 0.0` and `minBalance = 0.0`.
   - Tracks `balance += creditPerAppend - stepCost` and returns `IsSufficient = minBalance >= 0.0`.
   - Validates counts, capacities, and finite non-negative `creditPerAppend`.
