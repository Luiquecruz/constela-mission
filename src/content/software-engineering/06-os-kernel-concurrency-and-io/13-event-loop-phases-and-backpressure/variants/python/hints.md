Use `collections.deque` for the `io`, `check`, `close`, and `microtasks` FIFO queues, and keep a list of `(due_tick, seq, callback_id)` entries for scheduled timers so only timers with `due_tick <= current_tick` fire on a given tick.

---

Inside `run_tick`, snapshot/drain each phase (`timers`, `io`, `check`, `close`), calling a shared `drain_microtasks()` helper right after each phase. That cleanly drains pre-queued microtasks after phase 1 (`timers`) before `io` starts while enforcing the per-turn `max_microtasks_per_turn` ceiling.

---

Backpressure clears in `consume_stream` **only** when `self._buffered_bytes <= self._low_water_mark`. If it drops into `(low_water_mark, high_water_mark)`, keep `self._backpressure_active` unchanged!
