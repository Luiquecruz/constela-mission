from __future__ import annotations


class GenerationalGc:
    def __init__(self, config: dict) -> None:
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

    def minor_collect(self) -> dict:
        raise NotImplementedError

    def major_collect(self) -> dict:
        raise NotImplementedError

    def stats(self) -> dict:
        raise NotImplementedError
