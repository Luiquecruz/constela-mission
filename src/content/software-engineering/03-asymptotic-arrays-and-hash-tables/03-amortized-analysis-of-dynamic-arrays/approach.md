1. Validate `appendCount` (`0..1_000_000`), `initialCapacity` (`1..1_000_000`), and `growthFactor` (`Number.isFinite` and `> 1`).
2. Loop `appendCount` times tracking `size`, `capacity`, `totalWrites`, `resizeCount`, and `maxSingleAppendCost`, growing capacity on overflow and charging `size + 1` writes on resize or `1` otherwise.
3. Compute `amortizedCost` safely (`0` when `appendCount === 0`), then implement `accountingBalance` reusing the same doubling resize rule and tracking `balance` and `minBalance`.
