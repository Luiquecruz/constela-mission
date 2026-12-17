from __future__ import annotations


class HeapAllocator:
    def __init__(
        self,
        total_bytes: int,
        alignment_bytes: int = 8,
        strategy: str = "first-fit",
    ) -> None:
        raise NotImplementedError

    def malloc(self, requested_bytes: int) -> dict:
        raise NotImplementedError

    def free(self, block_id: int) -> None:
        raise NotImplementedError

    def stats(self) -> dict:
        raise NotImplementedError
