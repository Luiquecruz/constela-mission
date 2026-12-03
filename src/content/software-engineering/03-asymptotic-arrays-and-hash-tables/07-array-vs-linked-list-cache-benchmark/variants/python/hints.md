Remember that every access pays `l1_hit_ns`, so `total_latency_ns = accesses * l1_hit_ns + line_transfers * ram_latency_ns` regardless of hit or miss.

---

Use `isinstance(v, bool)` guards when validating integer and float fields in `config` because `bool` subclasses `int` in Python.

---

Factor the single-line streaming accumulator into a small helper reused for both the array trace and `linked_node_addresses`.
