Seed `minor_collect` from BOTH young `roots` (`gen < 2`) AND every live `remembered_set` edge `from_id -> to_id` (`from.gen == 2 and to.gen < 2`).

---

Never sweep `gen == 2` objects inside `minor_collect()`, even if they lack incoming roots; Tenured garbage reclaims only in `major_collect()`.

---

Rebuild the remembered set cleanly after survivor promotion so edges from newly promoted Gen 2 objects to young objects remain tracked and edges to newly Tenured objects drop.
