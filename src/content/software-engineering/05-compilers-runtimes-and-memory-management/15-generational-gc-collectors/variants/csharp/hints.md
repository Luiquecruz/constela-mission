Trace young objects (`Gen < 2`) starting from young `_roots` AND live remembered edges `(fromId -> toId)` where `from.Gen == 2 && to.Gen < 2`.

---

Keep Gen 2 objects untouched inside `MinorCollect()`, sweeping them only inside `MajorCollect()`.

---

Rebuild `_remembered` cleanly after promotions and sweeps using loops (no LINQ `.Sum()`).
