from __future__ import annotations


class BloomLruCache:
    def __init__(self, config: dict, backing_store: dict[str, str]) -> None:
        raise NotImplementedError

    def get(self, key: str) -> dict:
        raise NotImplementedError

    def put(self, key: str, value: str) -> None:
        raise NotImplementedError

    def stats(self) -> dict:
        raise NotImplementedError
