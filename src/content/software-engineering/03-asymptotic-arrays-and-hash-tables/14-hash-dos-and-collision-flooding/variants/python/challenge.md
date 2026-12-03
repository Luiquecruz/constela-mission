Implement two functions demonstrating Hash DoS collision flooding and keyed-seed mitigation in Python:

1. `seeded_hash_32(key: str, seed: int) -> int`
   - Rejects non-`str` `key` and `bool` or non-uint32 `seed` (`0..0xFFFFFFFF`).
   - Computes UTF-8 FNV-1a seeded via `0x811C9DC5 ^ seed` followed by Murmur3 `fmix32` avalanche (`& 0xFFFFFFFF`).

2. `simulate_hash_flood(keys: list[str], config: dict) -> dict`
   - `config` contains `"bucket_count"`, `"seed"` (`int | None`), and `"max_bucket_threshold"`.
   - Routes keys via unseeded UTF-8 byte sum `% bucket_count` when `seed is None`, or `seeded_hash_32(key, seed) % bucket_count` when `seed is not None` (including `seed == 0`).
   - Returns `{"total_comparisons", "max_bucket_depth", "degraded_buckets", "quadratic_risk"}`.
