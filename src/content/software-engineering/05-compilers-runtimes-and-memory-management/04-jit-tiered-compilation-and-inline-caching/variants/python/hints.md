Flip `ic_state` permanently to `"megamorphic"` as soon as unique cached shapes exceed `max_polymorphic_shapes` so even previously cached shapes pay `mega_penalty_ns`.

---

Guard numeric config fields against `bool` (`isinstance(v, bool)`) and non-finite floats (`math.isfinite`).

---

Reset `hotness = 0` and charge `deopt_penalty_ns + interpreter_cost_ns` on an optimizing-tier numeric-type bailout.
