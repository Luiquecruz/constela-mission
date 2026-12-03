BASE_CONFIG = {
    "mode_switch_ns": 150.0,
    "context_switch_ns": 2000.0,
    "cache_refill_penalty_ns": 3000.0,
    "per_byte_copy_ns": 0.5,
    "batch_buffer_bytes": 256,
    "max_pending_ops": 4,
}


@test("reduces mode switches and latency by coalescing small writes into buffered syscalls")
def _():
    requests = [{"bytes": 64, "forces_context_switch": False} for _ in range(8)]
    res = mod.simulate_syscall_workload(BASE_CONFIG, requests)

    assert res["total_bytes"] == 512
    assert res["unbuffered"] == {
        "syscalls": 8,
        "context_switches": 0,
        "total_latency_ns": approx(2656.0, abs=1e-9, rel=0),
    }
    assert res["batched"] == {
        "syscalls": 2,
        "context_switches": 0,
        "total_latency_ns": approx(856.0, abs=1e-9, rel=0),
    }
    assert res["syscall_reduction_ratio"] == approx(4.0, abs=1e-9, rel=0)
    assert res["latency_speedup_ratio"] == approx(2656.0 / 856.0, abs=1e-9, rel=0)


# beginner mistake: forgetting to flush trailing buffered bytes at the end of the request stream
@test("flushes trailing partial batches cleanly at the end of the request stream")
def _():
    requests = [
        {"bytes": 100, "forces_context_switch": False},
        {"bytes": 100, "forces_context_switch": False},
        {"bytes": 100, "forces_context_switch": False},
    ]
    res = mod.simulate_syscall_workload(BASE_CONFIG, requests)

    assert res["total_bytes"] == 300
    assert res["batched"] == {
        "syscalls": 2,
        "context_switches": 0,
        "total_latency_ns": approx(750.0, abs=1e-9, rel=0),
    }


@test("charges context switch and cache refill penalties whenever a request blocks")
def _():
    requests = [
        {"bytes": 64, "forces_context_switch": False},
        {"bytes": 64, "forces_context_switch": False},
        {"bytes": 128, "forces_context_switch": True},
    ]
    res = mod.simulate_syscall_workload(BASE_CONFIG, requests)

    assert res["unbuffered"]["syscalls"] == 3
    assert res["unbuffered"]["context_switches"] == 1
    assert res["batched"]["syscalls"] == 2
    assert res["batched"]["context_switches"] == 1
    assert res["batched"]["total_latency_ns"] == approx(5728.0, abs=1e-9, rel=0)


@test("handles empty streams cleanly and rejects invalid syscall configuration parameters")
async def _():
    assert mod.simulate_syscall_workload(BASE_CONFIG, []) == {
        "total_bytes": 0,
        "unbuffered": {"syscalls": 0, "context_switches": 0, "total_latency_ns": 0.0},
        "batched": {"syscalls": 0, "context_switches": 0, "total_latency_ns": 0.0},
        "syscall_reduction_ratio": 1.0,
        "latency_speedup_ratio": 1.0,
    }

    await capture_error(lambda: mod.simulate_syscall_workload({**BASE_CONFIG, "mode_switch_ns": 0}, []))
    await capture_error(
        lambda: mod.simulate_syscall_workload({**BASE_CONFIG, "batch_buffer_bytes": 0}, [])
    )
    await capture_error(
        lambda: mod.simulate_syscall_workload(
            BASE_CONFIG, [{"bytes": 0, "forces_context_switch": False}]
        )
    )
