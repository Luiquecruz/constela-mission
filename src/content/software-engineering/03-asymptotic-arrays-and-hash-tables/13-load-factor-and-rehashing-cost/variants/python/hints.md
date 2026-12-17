Track unique seen keys in a `set[str]` so repeated updates skip rehash checks without changing `size`.

---

Use a `while (size + 1) / capacity > max_load_factor` loop before adding the new key to `seen`, ensuring `total_rehashed_entries` accumulates only existing entries.

---

Guard integer and float config inputs with `isinstance(value, bool)` in Python.
