1. Validate `ram_latency_ns`, non-empty `levels`, and each level's `name`, finite non-negative `hit_time_ns`, and `miss_rate` in `[0, 1]`.
2. Start with `reach = 1.0` and iterate through `levels`, appending `reach * hit_time_ns` to `breakdown` and scaling `reach` by `miss_rate`.
3. Append `"RAM"` with `reach * ram_latency_ns` and return the total `amat_ns` along with `breakdown`.
