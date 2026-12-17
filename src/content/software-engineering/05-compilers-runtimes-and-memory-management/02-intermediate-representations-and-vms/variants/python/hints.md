Pop `right = stack.pop()` first and `left = stack.pop()` second in `"SUB"`, then push `left - right`.

---

Guard every integer config field, slot, register index, and jump target with `isinstance(v, int) and not isinstance(v, bool)`.

---

Increment `steps` before running each opcode; raise `ValueError` once `steps > max_steps` or when `pc` exits `instructions` without `"HALT"`.
