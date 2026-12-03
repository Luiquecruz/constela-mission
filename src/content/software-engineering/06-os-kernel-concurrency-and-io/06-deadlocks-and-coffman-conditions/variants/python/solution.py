from collections import deque


def _validate_id(value: str, label: str) -> str:
    if not isinstance(value, str) or len(value.strip()) == 0:
        raise ValueError(f"{label} must be a non-empty string")
    return value


def _rotate_cycle(cycle: list[str]) -> list[str]:
    min_idx = 0
    for i in range(1, len(cycle)):
        if cycle[i] < cycle[min_idx]:
            min_idx = i
    return cycle[min_idx:] + cycle[:min_idx]


class LockManager:
    def __init__(self, enforce_lock_order: bool = False) -> None:
        if not isinstance(enforce_lock_order, bool):
            raise TypeError("enforce_lock_order must be a bool")
        self._enforce_lock_order = enforce_lock_order
        self._owners: dict[str, str] = {}
        self._waiters: dict[str, deque[str]] = {}
        self._held: dict[str, set[str]] = {}
        self._waiting_on: dict[str, str] = {}

    def _trace_cycle_from(self, start_thread: str) -> list[str] | None:
        visited: dict[str, int] = {}
        path: list[str] = []
        curr: str | None = start_thread

        while curr is not None:
            if curr in visited:
                return _rotate_cycle(path[visited[curr] :])
            visited[curr] = len(path)
            path.append(curr)
            wait_lock = self._waiting_on.get(curr)
            if wait_lock is None:
                return None
            curr = self._owners.get(wait_lock)

        return None

    def acquire(self, thread_id: str, lock_id: str) -> dict:
        tid = _validate_id(thread_id, "thread_id")
        lid = _validate_id(lock_id, "lock_id")

        if tid in self._waiting_on:
            raise ValueError(f"thread '{tid}' is already blocked waiting on a lock")

        held_set = self._held.get(tid)
        if held_set is not None and lid in held_set:
            raise ValueError(f"thread '{tid}' already holds lock '{lid}'")

        if self._enforce_lock_order and held_set:
            for existing_lock in held_set:
                if lid <= existing_lock:
                    raise ValueError(
                        f"lock order violation: cannot acquire '{lid}' while holding '{existing_lock}'"
                    )

        owner = self._owners.get(lid)
        if owner is None:
            self._owners[lid] = tid
            if held_set is None:
                held_set = set()
                self._held[tid] = held_set
            held_set.add(lid)
            return {"status": "acquired", "deadlocked": False, "cycle": None}

        queue = self._waiters.get(lid)
        if queue is None:
            queue = deque()
            self._waiters[lid] = queue
        queue.append(tid)
        self._waiting_on[tid] = lid

        cycle = self._trace_cycle_from(tid)
        return {
            "status": "blocked",
            "deadlocked": cycle is not None,
            "cycle": cycle,
        }

    def release(self, thread_id: str, lock_id: str) -> str | None:
        tid = _validate_id(thread_id, "thread_id")
        lid = _validate_id(lock_id, "lock_id")

        owner = self._owners.get(lid)
        if owner != tid:
            raise ValueError(f"thread '{tid}' does not own lock '{lid}'")

        held_set = self._held.get(tid)
        if held_set is not None:
            held_set.discard(lid)
            if len(held_set) == 0:
                del self._held[tid]

        queue = self._waiters.get(lid)
        if queue and len(queue) > 0:
            next_tid = queue.popleft()
            if len(queue) == 0:
                del self._waiters[lid]
            del self._waiting_on[next_tid]
            self._owners[lid] = next_tid
            next_held = self._held.get(next_tid)
            if next_held is None:
                next_held = set()
                self._held[next_tid] = next_held
            next_held.add(lid)
            return next_tid

        del self._owners[lid]
        return None

    def detect_deadlocks(self) -> list[list[str]]:
        unique: dict[tuple[str, ...], list[str]] = {}
        for tid in sorted(self._waiting_on.keys()):
            cycle = self._trace_cycle_from(tid)
            if cycle is not None:
                key = tuple(cycle)
                if key not in unique:
                    unique[key] = cycle
        return [unique[k] for k in sorted(unique.keys())]
