@test("quantifies cache line reduction and speedup of structure of arrays")
def _():
    result = mod.compare_aos_vs_soa(
        {
            "record_count": 16,
            "hot_field_bytes": 8,
            "cold_fields_bytes": 56,
            "line_size_bytes": 64,
            "l1_hit_ns": 1.0,
            "ram_latency_ns": 100.0,
        }
    )

    assert result["aos"]["line_transfers"] == 16
    assert result["aos"]["coalesced_hits"] == 0
    assert result["aos"]["bytes_transferred"] == 1024
    assert result["aos"]["useful_bytes"] == 128
    assert result["aos"]["cache_utilization"] == approx(0.125, abs=1e-9, rel=0)
    assert result["aos"]["total_latency_ns"] == approx(1616.0, abs=1e-9, rel=0)

    assert result["soa"]["line_transfers"] == 2
    assert result["soa"]["coalesced_hits"] == 14
    assert result["soa"]["bytes_transferred"] == 128
    assert result["soa"]["useful_bytes"] == 128
    assert result["soa"]["cache_utilization"] == approx(1.0, abs=1e-9, rel=0)
    assert result["soa"]["total_latency_ns"] == approx(216.0, abs=1e-9, rel=0)

    assert result["line_reduction_ratio"] == approx(8.0, abs=1e-9, rel=0)
    assert result["latency_speedup_ratio"] == approx(1616.0 / 216.0, abs=1e-9, rel=0)


# beginner mistake: computing transferred bytes as useful bytes instead of line transfers times line size
@test("measures partial cache line utilization accurately on small batches")
def _():
    result = mod.compare_aos_vs_soa(
        {
            "record_count": 2,
            "hot_field_bytes": 8,
            "cold_fields_bytes": 24,
            "line_size_bytes": 64,
            "l1_hit_ns": 1.0,
            "ram_latency_ns": 100.0,
        }
    )

    assert result["aos"]["bytes_transferred"] == 64
    assert result["aos"]["useful_bytes"] == 16
    assert result["aos"]["cache_utilization"] == approx(0.25, abs=1e-9, rel=0)
    assert result["soa"]["bytes_transferred"] == 64
    assert result["soa"]["cache_utilization"] == approx(0.25, abs=1e-9, rel=0)


@test("handles zero records cleanly without dividing by zero")
def _():
    result = mod.compare_aos_vs_soa(
        {
            "record_count": 0,
            "hot_field_bytes": 8,
            "cold_fields_bytes": 56,
            "line_size_bytes": 64,
            "l1_hit_ns": 1.0,
            "ram_latency_ns": 100.0,
        }
    )

    assert result["aos"]["cache_utilization"] == approx(0.0, abs=1e-9, rel=0)
    assert result["aos"]["amat_ns"] == approx(0.0, abs=1e-9, rel=0)
    assert result["line_reduction_ratio"] == approx(1.0, abs=1e-9, rel=0)
    assert result["latency_speedup_ratio"] == approx(1.0, abs=1e-9, rel=0)


@test("rejects invalid record counts, field sizes, and non power of two lines")
async def _():
    await capture_error(
        lambda: mod.compare_aos_vs_soa(
            {
                "record_count": -1,
                "hot_field_bytes": 8,
                "cold_fields_bytes": 8,
                "line_size_bytes": 64,
                "l1_hit_ns": 1.0,
                "ram_latency_ns": 100.0,
            }
        )
    )
    await capture_error(
        lambda: mod.compare_aos_vs_soa(
            {
                "record_count": 4,
                "hot_field_bytes": 128,
                "cold_fields_bytes": 8,
                "line_size_bytes": 64,
                "l1_hit_ns": 1.0,
                "ram_latency_ns": 100.0,
            }
        )
    )
    await capture_error(
        lambda: mod.compare_aos_vs_soa(
            {
                "record_count": 4,
                "hot_field_bytes": 8,
                "cold_fields_bytes": 8,
                "line_size_bytes": 48,
                "l1_hit_ns": 1.0,
                "ram_latency_ns": 100.0,
            }
        )
    )
    await capture_error(
        lambda: mod.compare_aos_vs_soa(
            {
                "record_count": True,
                "hot_field_bytes": 8,
                "cold_fields_bytes": 8,
                "line_size_bytes": 64,
                "l1_hit_ns": 1.0,
                "ram_latency_ns": 100.0,
            }
        )
    )
