Maintain dictionaries `lockId -> owner`, `lockId -> Queue<string>` waiters, `threadId -> HashSet<string>` held locks, and `threadId -> waitingLockId`. Every blocked thread has out-degree at most 1 in the wait-for graph.

---

Use `string.CompareOrdinal` for both canonical lock ordering and cycle rotation so behavior matches ASCII/UTF-16 code-unit order deterministically across locales.

---

Avoid LINQ chains like `.OrderBy()` on arrays inside cycle deduplication when a simple explicit loop + `Array.Sort` with a comparison delegate gives fast, self-contained C# code.
