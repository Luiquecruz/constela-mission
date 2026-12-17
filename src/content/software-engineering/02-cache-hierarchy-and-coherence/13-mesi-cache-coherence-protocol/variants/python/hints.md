Initialize `states = ["I"] * core_count`. Local read hits (`M`/`E`/`S`), local `M` writes, and `E -> M` write upgrades never emit a bus transaction.

---

On a write from `"S"` or `"I"`, loop over every peer core `o != core` whose state is not `"I"`, increment `invalidations` per invalidated peer, and increment `writebacks` if a peer was `"M"`.

---

Validate `isinstance(op, str)` before checking `op in ("read", "write")` and reject `isinstance(v, bool)` for `core_count` and `core`.
