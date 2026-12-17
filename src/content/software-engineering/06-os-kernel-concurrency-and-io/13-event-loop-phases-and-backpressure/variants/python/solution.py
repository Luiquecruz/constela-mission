from collections import deque


def _require_non_negative_int(value: int, name: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value < 0:
        raise ValueError(f"{name} must be a non-negative integer")
    return value


def _require_positive_int(value: int, name: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value <= 0:
        raise ValueError(f"{name} must be a positive integer")
    return value


def _require_id(callback_id: str) -> str:
    if not isinstance(callback_id, str) or len(callback_id.strip()) == 0:
        raise ValueError("callback_id must be a non-empty string")
    return callback_id


class EventLoopEngine:
    def __init__(self, config: dict) -> None:
        if not isinstance(config, dict):
            raise TypeError("config must be a dict")
        max_micro = _require_positive_int(
            config.get("max_microtasks_per_turn"), "max_microtasks_per_turn"
        )
        hwm = _require_positive_int(config.get("high_water_mark"), "high_water_mark")
        lwm = _require_non_negative_int(config.get("low_water_mark"), "low_water_mark")
        if lwm >= hwm:
            raise ValueError("low_water_mark must be strictly less than high_water_mark")

        self._max_microtasks_per_turn = max_micro
        self._high_water_mark = hwm
        self._low_water_mark = lwm

        self._timer_seq = 0
        self._timers: list[tuple[int, int, str]] = []
        self._io_queue: deque[str] = deque()
        self._check_queue: deque[str] = deque()
        self._close_queue: deque[str] = deque()
        self._microtasks: deque[str] = deque()

        self._buffered_bytes = 0
        self._backpressure_active = False

    def schedule_timer(self, callback_id: str, due_tick: int) -> None:
        cid = _require_id(callback_id)
        due = _require_non_negative_int(due_tick, "due_tick")
        self._timers.append((due, self._timer_seq, cid))
        self._timer_seq += 1

    def enqueue_io(self, callback_id: str) -> None:
        self._io_queue.append(_require_id(callback_id))

    def enqueue_check(self, callback_id: str) -> None:
        self._check_queue.append(_require_id(callback_id))

    def enqueue_close(self, callback_id: str) -> None:
        self._close_queue.append(_require_id(callback_id))

    def enqueue_microtask(self, callback_id: str) -> None:
        self._microtasks.append(_require_id(callback_id))

    def write_stream(self, bytes_count: int) -> dict:
        amount = _require_positive_int(bytes_count, "bytes_count")
        self._buffered_bytes += amount
        if self._buffered_bytes >= self._high_water_mark:
            self._backpressure_active = True
        return {
            "buffered_bytes": self._buffered_bytes,
            "apply_backpressure": self._backpressure_active,
        }

    def consume_stream(self, bytes_count: int) -> dict:
        amount = _require_positive_int(bytes_count, "bytes_count")
        drained = min(self._buffered_bytes, amount)
        self._buffered_bytes -= drained
        if self._buffered_bytes <= self._low_water_mark:
            self._backpressure_active = False
        return {
            "drained_bytes": drained,
            "buffered_bytes": self._buffered_bytes,
            "apply_backpressure": self._backpressure_active,
        }

    def run_tick(self, current_tick: int) -> dict:
        tick = _require_non_negative_int(current_tick, "current_tick")
        executed: list[dict] = []
        microtasks_run = 0

        def drain_microtasks() -> None:
            nonlocal microtasks_run
            while self._microtasks and microtasks_run < self._max_microtasks_per_turn:
                executed.append({"phase": "microtask", "id": self._microtasks.popleft()})
                microtasks_run += 1

        due_timers = [t for t in self._timers if t[0] <= tick]
        self._timers = [t for t in self._timers if t[0] > tick]
        due_timers.sort(key=lambda t: (t[0], t[1]))
        for _, _, cid in due_timers:
            executed.append({"phase": "timers", "id": cid})
        drain_microtasks()

        while self._io_queue:
            executed.append({"phase": "io", "id": self._io_queue.popleft()})
        drain_microtasks()

        while self._check_queue:
            executed.append({"phase": "check", "id": self._check_queue.popleft()})
        drain_microtasks()

        while self._close_queue:
            executed.append({"phase": "close", "id": self._close_queue.popleft()})
        drain_microtasks()

        pending = len(self._microtasks)
        return {
            "tick": tick,
            "executed": executed,
            "microtasks_run": microtasks_run,
            "microtask_budget_hit": pending > 0,
            "pending_microtasks": pending,
            "backpressure_active": self._backpressure_active,
        }
