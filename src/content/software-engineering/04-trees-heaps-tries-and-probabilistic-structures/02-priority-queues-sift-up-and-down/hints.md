During `siftDown`, compare the current node against BOTH `left = 2 * idx + 1` (if `< len`) and `right = 2 * idx + 2` (if `< len`), picking the strictly smaller child before swapping.

---

Attach a monotonically increasing `seq` counter inside each internal heap node so equal `priority` values preserve exact FIFO tie-breaking across heap swaps.

---

Return public `{ id, priority }` objects without leaking the internal `seq` field.
