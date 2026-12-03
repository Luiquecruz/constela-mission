Use `Queue<string>` for `_ioQueue`, `_checkQueue`, `_closeQueue`, and `_microtasks`, plus a `List<TimerEntry>` tracking `(Id, DueTick, Seq)` for due-date filtering and deterministic tie-breaking.

---

Avoid LINQ queries inside `RunTick`: partition `_timers` into due and future lists with a `foreach` loop, sort due timers with `List.Sort`, and drain each phase + microtask budget cleanly.

---

Clear `_backpressureActive = false` in `ConsumeStream` strictly when `_bufferedBytes <= _lowWaterMark`.
