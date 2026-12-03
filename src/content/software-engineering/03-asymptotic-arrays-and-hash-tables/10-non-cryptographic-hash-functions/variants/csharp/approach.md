1. Implement `Fnv1a32` over `Encoding.UTF8.GetBytes` with `unchecked` `uint` wrap-around multiplication.
2. Implement `AvalancheMix32` applying unsigned shifts (`>> 16`, `>> 13`, `>> 16`) and Murmur3 multipliers on `uint`.
3. Implement `MeasureBucketDistribution` validating inputs, accumulating bucket counts modulo `(uint)bucketCount`, and summarizing max load, empty buckets, and collisions.
