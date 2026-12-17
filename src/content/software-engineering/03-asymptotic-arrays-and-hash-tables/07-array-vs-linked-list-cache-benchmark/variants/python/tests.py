# beginner mistake: adding L1 hit latency only on coalesced hits instead of charging every memory access
@test("charges hit latency on every access and quantifies contiguous speedup")
def _():
    linked = [i * 128 for i in range(16)]
    result = mod.compare_traversal_locality(
        {
            "item_count": 16,
            "array_element_bytes": 4,
            "linked_node_addresses": linked,
            "line_size_bytes": 64,
            "l1_hit_ns": 1.0,
            "ram_latency_ns": 100.0,
        }
    )

    assert result["array_result"]["line_transfers"] == 1
    assert result["array_result"]["coalesced_hits"] == 15
    assert result["array_result"]["total_latency_ns"] == approx(116.0, abs=1e-9, rel=0)
    assert result["array_result"]["amat_ns"] == approx(7.25, abs=1e-9, rel=0)

    assert result["linked_list_result"]["line_transfers"] == 16
    assert result["linked_list_result"]["coalesced_hits"] == 0
    assert result["linked_list_result"]["total_latency_ns"] == approx(1616.0, abs=1e-9, rel=0)
    assert result["linked_list_result"]["amat_ns"] == approx(101.0, abs=1e-9, rel=0)

    assert result["speedup_ratio"] == approx(1616.0 / 116.0, abs=1e-9, rel=0)


@test("counts partial coalescing when multi line contiguous scans cross boundaries")
def _():
    result = mod.compare_traversal_locality(
        {
            "item_count": 8,
            "array_element_bytes": 16,
            "linked_node_addresses": [0, 64, 128, 192, 0, 64, 128, 192],
            "line_size_bytes": 64,
            "l1_hit_ns": 2.0,
            "ram_latency_ns": 80.0,
        }
    )

    assert result["array_result"]["line_transfers"] == 2
    assert result["array_result"]["coalesced_hits"] == 6
    assert result["linked_list_result"]["line_transfers"] == 8
    assert result["speedup_ratio"] == approx((8 * 2 + 8 * 80) / (8 * 2 + 2 * 80), abs=1e-9, rel=0)


@test("handles empty traversal traces without zero division")
def _():
    result = mod.compare_traversal_locality(
        {
            "item_count": 0,
            "array_element_bytes": 4,
            "linked_node_addresses": [],
            "line_size_bytes": 64,
            "l1_hit_ns": 1.0,
            "ram_latency_ns": 100.0,
        }
    )

    assert result["array_result"]["amat_ns"] == approx(0.0, abs=1e-9, rel=0)
    assert result["linked_list_result"]["amat_ns"] == approx(0.0, abs=1e-9, rel=0)
    assert result["speedup_ratio"] == approx(1.0, abs=1e-9, rel=0)


@test("rejects mismatched counts, negative addresses, and invalid line sizes")
async def _():
    await capture_error(
        lambda: mod.compare_traversal_locality(
            {
                "item_count": 2,
                "array_element_bytes": 4,
                "linked_node_addresses": [0],
                "line_size_bytes": 64,
                "l1_hit_ns": 1.0,
                "ram_latency_ns": 100.0,
            }
        )
    )
    await capture_error(
        lambda: mod.compare_traversal_locality(
            {
                "item_count": 1,
                "array_element_bytes": 4,
                "linked_node_addresses": [-8],
                "line_size_bytes": 64,
                "l1_hit_ns": 1.0,
                "ram_latency_ns": 100.0,
            }
        )
    )
    await capture_error(
        lambda: mod.compare_traversal_locality(
            {
                "item_count": 1,
                "array_element_bytes": 4,
                "linked_node_addresses": [0],
                "line_size_bytes": 48,
                "l1_hit_ns": 1.0,
                "ram_latency_ns": 100.0,
            }
        )
    )
    await capture_error(
        lambda: mod.compare_traversal_locality(
            {
                "item_count": True,
                "array_element_bytes": 4,
                "linked_node_addresses": [],
                "line_size_bytes": 64,
                "l1_hit_ns": 1.0,
                "ram_latency_ns": 100.0,
            }
        )
    )
