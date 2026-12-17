Maintain a `List<(int Offset, int Size)>` sorted ascending by `Offset` so `Free(int blockId)` coalesces cleanly with `insertIdx + 1` and `insertIdx - 1`.

---

Compute `ExternalFragmentationRatio` using `(double)largest / freeBytes` and guard `freeBytes == 0` to return `0.0`.

---

Subtract each block's `InternalWaste` from the running internal-waste total inside `Free`.
