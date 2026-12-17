1. Validate `ramLatencyNs`, non-empty non-sparse `levels`, and each level's `name`, `hitTimeNs`, and `missRate` in `[0, 1]`.
2. Initialize `reach = 1` and an empty `breakdown` list.
3. For each level, record `reach * hitTimeNs` under `level.name` and multiply `reach` by `level.missRate`.
4. Append the final `"RAM"` contribution (`reach * ramLatencyNs`) and sum every contribution to produce `amatNs`.
