Expand the nested AMAT formula using a `reach` probability initialized to `1.0` for `levels[0]`.

---

Always check `isinstance(v, bool)` alongside `isinstance(v, (int, float))` and `math.isfinite(v)` so booleans and `NaN`/`inf` raise `ValueError`.

---

Add `{"name": "RAM", "contribution_ns": reach * ram_latency_ns}` after the loop and sum every entry's `contribution_ns` to get `amat_ns`.
