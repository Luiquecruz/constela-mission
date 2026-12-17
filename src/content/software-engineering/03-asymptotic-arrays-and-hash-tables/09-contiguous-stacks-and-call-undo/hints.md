Executing a new `apply` command after an `undo` creates a fresh timeline branch, so always clear `redoStack` inside the `apply` handler.

---

In `validateDelimiters`, remember that leftover opening brackets on the stack at the end of the string are still invalid (`errorIndex: source.length`), even though no closer mismatched mid-string.

---

Track a head cursor (`undoStart`) on the undo array (compacting occasionally when wasted prefix grows) so evicting the oldest bottom entry stays O(1) amortized instead of shifting on every push.
