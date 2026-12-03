Round `(16 + locals_bytes)` upward to a multiple of `alignment_bytes` using integer math `((16 + locals_bytes + alignment_bytes - 1) // alignment_bytes) * alignment_bytes`.

---

Guard against stack overflow BEFORE subtracting `frame_size_bytes` from `sp` or modifying `frames`.

---

Exclude `bool` from integer inputs with `isinstance(v, bool)`.
