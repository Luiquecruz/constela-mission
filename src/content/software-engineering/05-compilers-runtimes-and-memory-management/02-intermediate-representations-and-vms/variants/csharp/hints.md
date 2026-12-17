Pop `right` first and `left` second in `"SUB"` so the expression computes `left - right` rather than `right - left`.

---

Increment `steps` before decoding each opcode, throwing `InvalidOperationException` once `steps > config.MaxSteps` or if `pc` exits `instructions` without `"HALT"`.

---

Use checked integer arithmetic or explicit bounds helpers for every register index, local slot, and jump target.
