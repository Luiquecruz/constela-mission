def seeded_hash_32(key: str, seed: int) -> int:
    # TODO: compute seeded unsigned 32-bit FNV-1a + fmix32 over UTF-8 bytes
    return 0


def simulate_hash_flood(keys: list[str], config: dict) -> dict:
    # TODO: simulate unseeded byte-sum flood vs seeded_hash_32 dispersion
    return {
        "total_comparisons": 0,
        "max_bucket_depth": 0,
        "degraded_buckets": 0,
        "quadratic_risk": False,
    }
