1. Validate `keys`, `config`, and `loadFactor` bounds cleanly.
2. Iterate `keys` with a `HashSet<string>` and run the geometric resize `while` loop whenever `(sizeBefore + 1) / capacity > MaxLoadFactor`.
3. Compute Knuth chaining and linear-probing expectations in `EstimateExpectedProbes`.
