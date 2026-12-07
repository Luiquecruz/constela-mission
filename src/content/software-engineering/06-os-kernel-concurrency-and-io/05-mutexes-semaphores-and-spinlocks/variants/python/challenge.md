Implement `Mutex`, `CountingSemaphore`, and `compare_spin_vs_sleep(config)` in Python:

1. **`Mutex`**:
   - `try_lock(self, thread_id: str) -> bool`: validate non-empty string `thread_id`; reject if already owner or waiting; acquire (`True`) if free else `False` without queueing.
   - `lock(self, thread_id: str) -> str`: validate `thread_id`; reject if already owner or waiting; return `"acquired"` if free else append to FIFO queue and return `"queued"`.
   - `unlock(self, thread_id: str) -> str | None`: reject unless `thread_id` is current owner; hand off directly to first FIFO waiter (`waiters.pop(0)`) and return its ID, or set `owner = None` and return `None`.
   - `state(self) -> dict`: `{"owner": owner, "waiters": list(waiters)}`.

2. **`CountingSemaphore`**:
   - `__init__(self, max_permits: int, initial_permits: int)`: guard `bool`; validate `1 <= max_permits <= 100_000` and `0 <= initial_permits <= max_permits`.
   - `acquire(self, thread_id: str) -> str`: validate `thread_id`; reject if already queued; decrement permit (`"acquired"`) if `permits > 0` else enqueue (`"queued"`).
   - `release(self) -> str | None`: pop/return first FIFO waiter if present; else reject if `permits >= max_permits`; else increment `permits` and return `None`.
   - `state(self) -> dict`: `{"permits", "max_permits", "waiters"}`.

3. **`compare_spin_vs_sleep(config: dict) -> dict`**:
   - Validate finite `hold_duration_ns > 0`, `context_switch_ns > 0`, `spin_poll_ns > 0` (reject `bool`).
   - `spin_cpu_burn_ns = math.ceil(hold_duration_ns / spin_poll_ns) * spin_poll_ns`, `spin_wakeup_latency_ns = spin_cpu_burn_ns`, `sleep_cpu_burn_ns = 2.0 * context_switch_ns`, `sleep_wakeup_latency_ns = hold_duration_ns + 2.0 * context_switch_ns`, `recommended = "spinlock" if spin_cpu_burn_ns < sleep_cpu_burn_ns else "mutex"`.
