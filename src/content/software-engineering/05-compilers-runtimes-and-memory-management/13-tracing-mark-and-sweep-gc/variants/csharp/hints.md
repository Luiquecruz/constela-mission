Use `if (_heap.ContainsKey(nextId) && marked.Add(nextId)) queue.Enqueue(nextId);` so cycles never revisit already-marked nodes.

---

Build a fresh `HashSet<string>(StringComparer.Ordinal)` per `Collect()` pass instead of keeping sticky mark flags across collection cycles.

---

Sort string lists via `list.Sort(StringComparer.Ordinal)` and sum byte sizes explicitly with loops rather than LINQ `.Sum()`.
