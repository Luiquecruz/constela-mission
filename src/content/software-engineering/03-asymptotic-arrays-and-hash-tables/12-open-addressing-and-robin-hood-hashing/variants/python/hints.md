Always mark deleted entries as a dedicated tombstone state instead of deleting back to empty so subsequent probes do not abort prematurely.

---

Use a dictionary `dict[int, ...]` for sparse storage so initializing a 100,000-slot table remains instantaneous while empty slots stay absent.

---

In Robin Hood lookups, stop early whenever an occupied slot's `psl` is strictly smaller than `dist` only as long as tombstone reuse has not invalidated that distance invariant; once a tombstone is reused in `"robin-hood"` mode, scan until `EMPTY` or `capacity` slots.
