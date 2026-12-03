Inside the `"apply"` branch of `RunUndoRedoHistory`, always clear the redo stack after committing a new mutation following an `"undo"`.

---

Use a `LinkedList<string>` (or head-indexed list) for `undo` so removing the oldest bottom entry runs in O(1) while popping from the top remains O(1).

---

Remember to reject `null` commands or `"apply"` commands with a `null` label before mutating state.
