_MASK32 = 0xFFFFFFFF
_MAX_BUCKETS = 100_000


def _validate_uint32(seed: int) -> int:
    if isinstance(seed, bool) or not isinstance(seed, int) or seed < 0 or seed > _MASK32:
        raise ValueError("seed must be an unsigned 32-bit integer")
    return seed


def seeded_hash_32(key: str, seed: int) -> int:
    if not isinstance(key, str):
        raise ValueError("key must be a str")
    h = (0x811C9DC5 ^ _validate_uint32(seed)) & _MASK32
    for b in key.encode("utf-8"):
        h = ((h ^ b) * 0x01000193) & _MASK32
    h ^= h >> 16
    h = (h * 0x85EBCA6B) & _MASK32
    h ^= h >> 13
    h = (h * 0xC2B2AE35) & _MASK32
    h ^= h >> 16
    return h & _MASK32


def simulate_hash_flood(keys: list[str], config: dict) -> dict:
    if not isinstance(keys, list):
        raise ValueError("keys must be a list")
    if not isinstance(config, dict):
        raise ValueError("config must be a dict")

    bucket_count = config["bucket_count"]
    if isinstance(bucket_count, bool) or not isinstance(bucket_count, int) or bucket_count < 1 or bucket_count > _MAX_BUCKETS:
        raise ValueError("bucket_count must be an integer between 1 and 100,000")

    max_threshold = config["max_bucket_threshold"]
    if isinstance(max_threshold, bool) or not isinstance(max_threshold, int) or max_threshold < 1:
        raise ValueError("max_bucket_threshold must be a positive integer")

    raw_seed = config["seed"]
    seed = None if raw_seed is None else _validate_uint32(raw_seed)

    buckets: dict[int, list[str]] = {}
    total_comparisons = 0

    for key in keys:
        if not isinstance(key, str):
            raise ValueError("every key must be a str")
        h = sum(key.encode("utf-8")) if seed is None else seeded_hash_32(key, seed)
        bucket_idx = h % bucket_count
        chain = buckets.get(bucket_idx)
        if chain is None:
            buckets[bucket_idx] = [key]
            continue

        found_at = -1
        for idx, existing in enumerate(chain):
            if existing == key:
                found_at = idx
                break
        if found_at >= 0:
            total_comparisons += found_at + 1
        else:
            total_comparisons += len(chain)
            chain.append(key)

    max_depth = max((len(c) for c in buckets.values()), default=0)
    degraded = sum(1 for c in buckets.values() if len(c) > max_threshold)
    return {
        "total_comparisons": total_comparisons,
        "max_bucket_depth": max_depth,
        "degraded_buckets": degraded,
        "quadratic_risk": degraded > 0,
    }
