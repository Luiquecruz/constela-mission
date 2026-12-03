from __future__ import annotations

from collections import deque
import math


def _check_thread_id(thread_id: object) -> str:
    if not isinstance(thread_id, str) or len(thread_id.strip()) == 0:
        raise ValueError("thread_id must be a non-empty string")
    return thread_id


def _check_int(v: object, low: int, high: int, label: str) -> int:
    if not isinstance(v, int) or isinstance(v, bool) or v < low or v > high:
        raise ValueError(f"{label} must be between {low} and {high}")
    return v


def _check_pos_float(v: object, label: str) -> float:
    if isinstance(v, bool) or not isinstance(v, (int, float)):
        raise ValueError(f"{label} must be numeric")
    f = float(v)
    if not math.isfinite(f) or f <= 0.0:
        raise ValueError(f"{label} must be finite > 0")
    return f


class Mutex:
    def __init__(self) -> None:
        self._owner: str | None = None
        self._waiters: deque[str] = deque()

    def try_lock(self, thread_id: str) -> bool:
        tid = _check_thread_id(thread_id)
        if self._owner == tid or tid in self._waiters:
            raise ValueError(f"Thread {tid} already holds or waits on this mutex")
        if self._owner is None:
            self._owner = tid
            return True
        return False

    def lock(self, thread_id: str) -> str:
        tid = _check_thread_id(thread_id)
        if self._owner == tid or tid in self._waiters:
            raise ValueError(f"Thread {tid} already holds or waits on this mutex")
        if self._owner is None:
            self._owner = tid
            return "acquired"
        self._waiters.append(tid)
        return "queued"

    def unlock(self, thread_id: str) -> str | None:
        tid = _check_thread_id(thread_id)
        if self._owner != tid:
            raise ValueError(f"Thread {tid} does not own mutex (owner={self._owner!r})")
        if self._waiters:
            nxt = self._waiters.popleft()
            self._owner = nxt
            return nxt
        self._owner = None
        return None

    def state(self) -> dict:
        return {"owner": self._owner, "waiters": list(self._waiters)}


class CountingSemaphore:
    def __init__(self, max_permits: int, initial_permits: int) -> None:
        self._max_permits = _check_int(max_permits, 1, 100_000, "max_permits")
        self._permits = _check_int(initial_permits, 0, self._max_permits, "initial_permits")
        self._waiters: deque[str] = deque()

    def acquire(self, thread_id: str) -> str:
        tid = _check_thread_id(thread_id)
        if tid in self._waiters:
            raise ValueError(f"Thread {tid} is already waiting on semaphore")
        if self._permits > 0:
            self._permits -= 1
            return "acquired"
        self._waiters.append(tid)
        return "queued"

    def release(self) -> str | None:
        if self._waiters:
            return self._waiters.popleft()
        if self._permits >= self._max_permits:
            raise ValueError("Semaphore permits cannot exceed max_permits")
        self._permits += 1
        return None

    def state(self) -> dict:
        return {
            "permits": self._permits,
            "max_permits": self._max_permits,
            "waiters": list(self._waiters),
        }


def compare_spin_vs_sleep(config: dict) -> dict:
    if not isinstance(config, dict):
        raise ValueError("config must be a dict")
    hold = _check_pos_float(config.get("hold_duration_ns"), "hold_duration_ns")
    ctx = _check_pos_float(config.get("context_switch_ns"), "context_switch_ns")
    poll = _check_pos_float(config.get("spin_poll_ns"), "spin_poll_ns")

    spin_burn = float(math.ceil(hold / poll) * poll)
    spin_wake = spin_burn
    sleep_burn = 2.0 * ctx
    sleep_wake = hold + 2.0 * ctx
    rec = "spinlock" if spin_burn < sleep_burn else "mutex"

    return {
        "spin_cpu_burn_ns": spin_burn,
        "spin_wakeup_latency_ns": spin_wake,
        "sleep_cpu_burn_ns": sleep_burn,
        "sleep_wakeup_latency_ns": sleep_wake,
        "recommended": rec,
    }
