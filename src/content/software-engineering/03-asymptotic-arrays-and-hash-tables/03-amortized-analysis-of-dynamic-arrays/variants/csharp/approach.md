1. Validate `appendCount` (`0..1_000_000`), `initialCapacity` (`1..1_000_000`), and `growthFactor` (`double.IsFinite` and `> 1.0`).
2. Loop `appendCount` times updating `size`, `capacity`, `totalWrites`, `resizeCount`, and `maxSingleAppendCost`.
3. Reuse doubling resize logic inside `AccountingBalance` and track `balance` and `minBalance`.
