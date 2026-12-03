from __future__ import annotations


class Mutex:
    def __init__(self) -> None:
        raise NotImplementedError

    def try_lock(self, thread_id: str) -> bool:
        raise NotImplementedError

    def lock(self, thread_id: str) -> str:
        raise NotImplementedError

    def unlock(self, thread_id: str) -> str | None:
        raise NotImplementedError

    def state(self) -> dict:
        raise NotImplementedError


class CountingSemaphore:
    def __init__(self, max_permits: int, initial_permits: int) -> None:
        raise NotImplementedError

    def acquire(self, thread_id: str) -> str:
        raise NotImplementedError

    def release(self) -> str | None:
        raise NotImplementedError

    def state(self) -> dict:
        raise NotImplementedError


def compare_spin_vs_sleep(config: dict) -> dict:
    raise NotImplementedError
