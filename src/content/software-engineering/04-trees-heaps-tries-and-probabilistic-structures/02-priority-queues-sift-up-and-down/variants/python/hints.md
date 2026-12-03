In `_sift_down`, compare against both `left = 2 * idx + 1` and `right = 2 * idx + 2` (when in bounds) so the smaller child is promoted on every swap.

---

Attach a monotonic sequence number inside each heap entry tuple `(priority, seq, item_id)` so equal-priority items pop strictly in FIFO order.

---

Reject `bool` values explicitly for `priority` and `k` using `isinstance(v, bool)`.
