def compare_traversal_locality(config: dict) -> dict:
    # TODO: validate config, simulate array vs linked-list streaming transfers, and return AMAT comparison
    empty = {
        "accesses": 0,
        "line_transfers": 0,
        "coalesced_hits": 0,
        "total_latency_ns": 0.0,
        "amat_ns": 0.0,
    }
    return {
        "array_result": empty,
        "linked_list_result": dict(empty),
        "speedup_ratio": 0.0,
    }
