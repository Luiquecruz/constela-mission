class LockManager:
    def __init__(self, enforce_lock_order: bool = False) -> None:
        self.enforce_lock_order = enforce_lock_order

    def acquire(self, thread_id: str, lock_id: str) -> dict:
        raise NotImplementedError("TODO: implement LockManager.acquire")

    def release(self, thread_id: str, lock_id: str) -> str | None:
        raise NotImplementedError("TODO: implement LockManager.release")

    def detect_deadlocks(self) -> list[list[str]]:
        raise NotImplementedError("TODO: implement LockManager.detect_deadlocks")
