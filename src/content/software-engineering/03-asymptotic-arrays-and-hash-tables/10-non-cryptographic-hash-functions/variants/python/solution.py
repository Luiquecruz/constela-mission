_MASK32 = 0xFFFFFFFF
_MAX_BUCKETS = 100_000


def fnv1a_32(text: str) -> int:
    if not isinstance(text, str):
        raise ValueError("text must be a str")
    h = 0x811C9DC5
    for b in text.encode("utf-8"):
        h = ((h ^ b) * 0x01000193) & _MASK32
    return h


def avalanche_mix_32(value: int) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value < 0 or value > _MASK32:
        raise ValueError("value must be an unsigned 32-bit integer")
    h = value & _MASK32
    h ^= h >> 16
    h = (h * 0x85EBCA6B) & _MASK32
    h ^= h >> 13
    h = (h * 0xC2B2AE35) & _MASK32
    h ^= h >> 16
    return h & _MASK32


def measure_bucket_distribution(
    keys: list[str],
    bucket_count: int,
    use_avalanche: bool = True,
) -> dict:
    if not isinstance(keys, list):
        raise ValueError("keys must be a list")
    if isinstance(bucket_count, bool) or not isinstance(bucket_count, int) or bucket_count < 1 or bucket_count > _MAX_BUCKETS:
        raise ValueError("bucket_count must be an integer between 1 and 100,000")
    if not isinstance(use_avalanche, bool):
        raise ValueError("use_avalanche must be a bool")

    bucket_counts = [0] * bucket_count
    for key in keys:
        if not isinstance(key, str):
            raise ValueError("every key must be a str")
        base = fnv1a_32(key)
        mixed = avalanche_mix_32(base) if use_avalanche else base
        bucket_counts[mixed % bucket_count] += 1

    max_load = max(bucket_counts)
    empty_buckets = sum(1 for c in bucket_counts if c == 0)
    collision_count = sum(c - 1 for c in bucket_counts if c > 1)
    return {
        "bucket_counts": bucket_counts,
        "max_bucket_load": max_load,
        "empty_buckets": empty_buckets,
        "collision_count": collision_count,
    }
