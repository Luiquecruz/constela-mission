from __future__ import annotations

import math


def _check_float(v: object, strictly_pos: bool, label: str) -> float:
    if isinstance(v, bool) or not isinstance(v, (int, float)):
        raise ValueError(f"{label} must be numeric")
    f = float(v)
    if not math.isfinite(f):
        raise ValueError(f"{label} must be finite")
    if strictly_pos and f <= 0.0:
        raise ValueError(f"{label} must be > 0")
    if not strictly_pos and f < 0.0:
        raise ValueError(f"{label} must be >= 0")
    return f


def _check_int(v: object, low: int, high: int, label: str) -> int:
    if not isinstance(v, int) or isinstance(v, bool) or v < low or v > high:
        raise ValueError(f"{label} must be an integer between {low} and {high}")
    return v


def simulate_syscall_workload(config: dict, requests: list[dict]) -> dict:
    if not isinstance(config, dict):
        raise ValueError("config must be a dict")
    if not isinstance(requests, list):
        raise ValueError("requests must be a list")

    mode_ns = _check_float(config.get("mode_switch_ns"), True, "mode_switch_ns")
    ctx_ns = _check_float(config.get("context_switch_ns"), True, "context_switch_ns")
    refill_ns = _check_float(config.get("cache_refill_penalty_ns"), False, "cache_refill_penalty_ns")
    copy_ns = _check_float(config.get("per_byte_copy_ns"), False, "per_byte_copy_ns")
    batch_bytes = _check_int(config.get("batch_buffer_bytes"), 1, 10_000_000, "batch_buffer_bytes")
    max_ops = _check_int(config.get("max_pending_ops"), 1, 100_000, "max_pending_ops")

    total_bytes = 0
    unbuf_sys = 0
    unbuf_ctx = 0
    unbuf_lat = 0.0

    batch_sys = 0
    batch_ctx = 0
    batch_lat = 0.0
    buf_bytes = 0
    buf_ops = 0

    def flush_batch() -> None:
        nonlocal batch_sys, batch_lat, buf_bytes, buf_ops
        if buf_bytes > 0:
            batch_sys += 1
            batch_lat += 2.0 * mode_ns + buf_bytes * copy_ns
            buf_bytes = 0
            buf_ops = 0

    for req in requests:
        if not isinstance(req, dict):
            raise ValueError("request must be a dict")
        b = _check_int(req.get("bytes"), 1, 10_000_000, "request.bytes")
        forces = req.get("forces_context_switch")
        if not isinstance(forces, bool):
            raise ValueError("forces_context_switch must be a bool")

        total_bytes += b
        unbuf_sys += 1
        unbuf_lat += 2.0 * mode_ns + b * copy_ns
        if forces:
            unbuf_ctx += 1
            unbuf_lat += ctx_ns + refill_ns

        if forces:
            flush_batch()
            batch_sys += 1
            batch_ctx += 1
            batch_lat += 2.0 * mode_ns + b * copy_ns + ctx_ns + refill_ns
        else:
            if buf_bytes > 0 and (buf_bytes + b > batch_bytes or buf_ops >= max_ops):
                flush_batch()
            buf_bytes += b
            buf_ops += 1
            if buf_bytes >= batch_bytes or buf_ops >= max_ops:
                flush_batch()

    flush_batch()

    sys_ratio = 1.0 if batch_sys == 0 else unbuf_sys / batch_sys
    lat_ratio = 1.0 if batch_lat == 0.0 else unbuf_lat / batch_lat
    return {
        "total_bytes": total_bytes,
        "unbuffered": {
            "syscalls": unbuf_sys,
            "context_switches": unbuf_ctx,
            "total_latency_ns": unbuf_lat,
        },
        "batched": {
            "syscalls": batch_sys,
            "context_switches": batch_ctx,
            "total_latency_ns": batch_lat,
        },
        "syscall_reduction_ratio": sys_ratio,
        "latency_speedup_ratio": lat_ratio,
    }
