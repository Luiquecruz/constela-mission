Compute `bytes_transferred = line_transfers * line_size_bytes`, NOT `useful_bytes`, because partial cache lines still pull full aligned blocks across the bus.

---

Reuse one shared simulation helper accepting `stride` (`hot + cold` vs `hot`) for both AoS and SoA results.

---

Guard integer and float config values against `bool` with `isinstance(v, bool)`.
