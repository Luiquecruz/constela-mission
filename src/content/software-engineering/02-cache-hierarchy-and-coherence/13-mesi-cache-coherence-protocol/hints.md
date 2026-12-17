Start every core in `'I'` and process operations one by one: local read hits (`M`/`E`/`S`), local `M` writes, and silent `E -> M` write upgrades never increment `busTransactions`.

---

When a core writes while in `'S'` or `'I'`, iterate across **all** other cores (`o !== c`)—not just the first sharer—and increment `invalidations` once per peer line transitioned to `'I'`.

---

Remember that a remote `'read'` missing on a line held in `'M'` by another core triggers a `writeback` (`writebacks++`) and transitions both cores to `'S'`.
