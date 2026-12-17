1. Implement `seeded_hash_32` validating `str` and uint32 `seed`, mixing UTF-8 bytes with FNV-1a and Murmur3 `fmix32` masked to 32 bits.
2. Validate `keys` and `config`, distinguishing `seed is None` from `seed == 0`.
3. Insert keys lazily into `dict[int, list[str]]`, counting comparisons and buckets exceeding `max_bucket_threshold`.
