Implement `compute_amat(levels: list[dict], ram_latency_ns: float) -> dict` in Python to compute multi-level Average Memory Access Time (AMAT) and its per-tier breakdown:

- Each item in `levels` is a dict with `"name"` (non-empty `str`), `"hit_time_ns"` (finite number `>= 0`), and `"miss_rate"` (finite number in `[0, 1]`).
- Rejects booleans (`bool`), `NaN`/`inf`, empty `levels`, invalid level fields, or negative `ram_latency_ns` with `ValueError`.
- Walks `levels` with `reach = 1.0`:
  - Appends `{"name": level["name"], "contribution_ns": reach * level["hit_time_ns"]}` to `breakdown`.
  - Updates `reach *= level["miss_rate"]`.
- Appends `{"name": "RAM", "contribution_ns": reach * ram_latency_ns}` and returns `{"amat_ns": total, "breakdown": breakdown}`.
