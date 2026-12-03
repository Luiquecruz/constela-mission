Round raw frame bytes `(16 + localsBytes)` upward with `Math.ceil((16 + localsBytes) / alignmentBytes) * alignmentBytes` before subtracting from `SP`.

---

Check `usedBytes + frameSizeBytes > maxBytes` BEFORE updating `stackPointer`, `framePointer`, `usedBytes`, or pushing onto `frames` so failed allocations remain atomic.

---

Return copies of frames in `snapshot()` so external callers mutating returned objects cannot corrupt internal stack invariants.
