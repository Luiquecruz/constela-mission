Use `StringComparer.Ordinal` when checking `Mutex` owner identity inside `Unlock` and throw `InvalidOperationException` if a non-owner tries unlocking.

---

Store waiters in a `List<string>` or `Queue<string>` and dequeue only the head element when waking a thread on unlock/release.

---

Validate finite positive floats with `double.IsFinite`.
