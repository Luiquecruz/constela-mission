def compare_aos_vs_soa(config: dict) -> dict:
    # TODO: validate config and return aos, soa, line_reduction_ratio, and latency_speedup_ratio
    empty = {
        "accesses": 0,
        "line_transfers": 0,
        "coalesced_hits": 0,
        "bytes_transferred": 0,
        "useful_bytes": 0,
        "cache_utilization": 0.0,
        "total_latency_ns": 0.0,
        "amat_ns": 0.0,
    }
    return {
        "aos": empty,
        "soa": dict(empty),
        "line_reduction_ratio": 1.0,
        "latency_speedup_ratio": 1.0,
    }
