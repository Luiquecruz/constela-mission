Use `Queue<TaskState>` for the runnable queue and `List<TaskState>` for `_ioWaiting`. Clone or validate `CoroutineOp[]` defensively in `Spawn`.

---

Inside the task slice, track `continuousCompute = 0`. Consecutive `"COMPUTE"` operations run back-to-back in the same `while` loop without yielding, accumulating `continuousCompute`.

---

Avoid LINQ chains inside `RunUntilComplete` when filtering woken tasks from `_ioWaiting`—use a simple `foreach` loop to split woken vs. still-waiting entries and sort `woken` with `List.Sort`.
