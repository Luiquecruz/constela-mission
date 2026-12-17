1. Implement `fnv1a_32` over `text.encode("utf-8")` bytes masking every multiplication with `& 0xFFFFFFFF`.
2. Implement `avalanche_mix_32` applying the Murmur3 `fmix32` shift/multiply sequence masked to 32 bits.
3. Build `measure_bucket_distribution` counting per-bucket hits, max load, empty buckets, and total collisions.
