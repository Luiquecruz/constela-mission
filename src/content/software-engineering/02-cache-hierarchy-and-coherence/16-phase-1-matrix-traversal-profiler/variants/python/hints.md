Both traversals use the same row-major layout `(r * cols + c) * element_bytes`—only the loop order changes (`r` outer vs `c` outer).

---

Create two separate cold cache simulations (each tracking `set_count` LRU lists of tags). On hit, move the tag to the tail; on miss, pop index `0` when at `ways` capacity and append the new tag.

---

Reject `isinstance(v, bool)` for every numeric input and `not math.isfinite(v)` for `l1_hit_ns` and `ram_latency_ns`.
