from __future__ import annotations


class MarkSweepCollector:
    def __init__(self) -> None:
        raise NotImplementedError

    def allocate(self, obj_id: str, size_bytes: int) -> None:
        raise NotImplementedError

    def add_root(self, obj_id: str) -> None:
        raise NotImplementedError

    def remove_root(self, obj_id: str) -> None:
        raise NotImplementedError

    def add_reference(self, from_id: str, to_id: str) -> None:
        raise NotImplementedError

    def remove_reference(self, from_id: str, to_id: str) -> None:
        raise NotImplementedError

    def collect(self) -> dict:
        raise NotImplementedError

    def live_ids(self) -> list[str]:
        raise NotImplementedError
