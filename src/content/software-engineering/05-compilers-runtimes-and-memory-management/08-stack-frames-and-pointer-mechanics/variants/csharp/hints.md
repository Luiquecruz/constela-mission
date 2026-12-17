Compute `frameSizeBytes = ((16 + localsBytes + alignmentBytes - 1) / alignmentBytes) * alignmentBytes` cleanly in integer arithmetic before touching pointers.

---

Verify `usedBytes + frameSizeBytes <= maxBytes` before mutating `_sp`, `_fp`, or `_frames` so overflowing pushes are side-effect-free.

---

Return a copy (`_frames.ToArray()`) in `Snapshot()` so external callers cannot alter internal stack state.
