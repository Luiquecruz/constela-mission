def simulate_rehashing(keys: list[str], config: dict) -> dict:
    # TODO: validate inputs, deduplicate keys, simulate rehash thresholds, and return metrics
    return {
        "unique_keys": 0,
        "final_capacity": 0,
        "final_load_factor": 0.0,
        "rehash_count": 0,
        "total_rehashed_entries": 0,
        "max_single_rehash_entries": 0,
    }


def estimate_expected_probes(load_factor: float) -> dict[str, float]:
    # TODO: compute chaining, hit, and miss probe estimates for 0 <= load_factor < 1
    return {
        "chaining_avg": 0.0,
        "linear_probing_hit_avg": 0.0,
        "linear_probing_miss_avg": 0.0,
    }
