Round `cursor` up to `alignment` cleanly with integer arithmetic: `((cursor + alignment - 1) // alignment) * alignment`.

---

Always update `struct_align = max(struct_align, effective_align)` so tail padding rounds `total_size` up to `line_size_bytes` whenever any field uses `isolate_line=True`.

---

Reject `isinstance(v, bool)` for `size`, `align`, and `line_size_bytes`, and validate optional `isolate_line` with `isinstance(val, bool)`.
