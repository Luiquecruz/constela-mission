@test("achieves high spatial hit rate on row-major matrix traversal")
def _():
    report = mod.profile_matrix_traversal(
        {"rows": 4, "cols": 16, "element_bytes": 8},
        {"cache_size_bytes": 512, "line_size_bytes": 64, "ways": 2, "l1_hit_ns": 1, "ram_latency_ns": 100},
    )
    assert report["row_major"]["accesses"] == 64
    assert report["row_major"]["misses"] == 8
    assert report["row_major"]["hits"] == 56
    assert report["row_major"]["hit_rate"] == approx(0.875, abs=1e-9, rel=0)


@test("suffers elevated cache misses on column-major strided traversal")
def _():
    report = mod.profile_matrix_traversal(
        {"rows": 4, "cols": 16, "element_bytes": 8},
        {"cache_size_bytes": 256, "line_size_bytes": 64, "ways": 1, "l1_hit_ns": 1, "ram_latency_ns": 100},
    )
    assert report["row_major"]["misses"] == 8
    assert report["col_major"]["misses"] == 64
    assert report["col_major"]["hits"] == 0


# beginner mistake: computing row-major addresses with r * rows + c instead of r * cols + c on rectangular matrices
@test("computes row-major byte offsets using column count instead of row count")
def _():
    report = mod.profile_matrix_traversal(
        {"rows": 2, "cols": 16, "element_bytes": 8},
        {"cache_size_bytes": 128, "line_size_bytes": 64, "ways": 1, "l1_hit_ns": 1, "ram_latency_ns": 100},
    )
    assert report["row_major"]["misses"] == 4
    assert report["row_major"]["hits"] == 28
    assert report["col_major"]["misses"] == 32
    assert report["col_major"]["hits"] == 0


@test("calculates latency totals and speedup ratio consistently with access time")
def _():
    report = mod.profile_matrix_traversal(
        {"rows": 2, "cols": 16, "element_bytes": 8},
        {"cache_size_bytes": 128, "line_size_bytes": 64, "ways": 1, "l1_hit_ns": 1, "ram_latency_ns": 100},
    )
    assert report["row_major"]["total_latency_ns"] == approx(432.0, abs=1e-9, rel=0)
    assert report["row_major"]["amat_ns"] == approx(13.5, abs=1e-9, rel=0)
    assert report["col_major"]["total_latency_ns"] == approx(3232.0, abs=1e-9, rel=0)
    assert report["col_major"]["amat_ns"] == approx(101.0, abs=1e-9, rel=0)
    assert report["speedup_ratio"] == approx(3232.0 / 432.0, abs=1e-9, rel=0)


@test("rejects invalid matrix dimensions and cache geometry")
async def _():
    valid_cache = {"cache_size_bytes": 512, "line_size_bytes": 64, "ways": 2, "l1_hit_ns": 1, "ram_latency_ns": 100}
    await capture_error(lambda: mod.profile_matrix_traversal({"rows": 0, "cols": 8, "element_bytes": 8}, valid_cache))
    await capture_error(lambda: mod.profile_matrix_traversal({"rows": 500, "cols": 300, "element_bytes": 4}, valid_cache))
    await capture_error(lambda: mod.profile_matrix_traversal({"rows": True, "cols": 8, "element_bytes": 8}, valid_cache))
    await capture_error(
        lambda: mod.profile_matrix_traversal(
            {"rows": 4, "cols": 4, "element_bytes": 8},
            {"cache_size_bytes": 384, "line_size_bytes": 64, "ways": 2, "l1_hit_ns": 1, "ram_latency_ns": 100},
        )
    )
    await capture_error(
        lambda: mod.profile_matrix_traversal(
            {"rows": 4, "cols": 4, "element_bytes": 8},
            {"cache_size_bytes": 512, "line_size_bytes": 64, "ways": 2, "l1_hit_ns": -1, "ram_latency_ns": 100},
        )
    )
