Always mark deleted entries as a dedicated tombstone state instead of deleting back to empty so subsequent probes do not abort prematurely.

---

Use a dictionary `dict[int, ...]` for sparse storage so initializing a 100,000-slot table remains instantaneous while empty slots stay absent.

---

In Robin Hood lookups, stop early whenever an occupied slot's `psl` is strictly smaller than the current probe distance `dist`.
