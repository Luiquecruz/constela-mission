def profile_matrix_traversal(matrix: dict, cache: dict) -> dict:
    # TODO: validate matrix and cache specs, simulate row-major vs col-major LRU traversals, and return metrics
    empty = {
        "accesses": 0,
        "hits": 0,
        "misses": 0,
        "hit_rate": 0.0,
        "total_latency_ns": 0.0,
        "amat_ns": 0.0,
    }
    return {"row_major": empty, "col_major": dict(empty), "speedup_ratio": 1.0}
