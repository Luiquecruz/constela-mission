from __future__ import annotations


class CallStackMachine:
    def __init__(
        self,
        stack_top_address: int,
        max_bytes: int,
        alignment_bytes: int = 16,
    ) -> None:
        raise NotImplementedError

    def push_frame(self, function_name: str, locals_bytes: int, return_address: int) -> dict:
        raise NotImplementedError

    def pop_frame(self) -> dict:
        raise NotImplementedError

    def snapshot(self) -> dict:
        raise NotImplementedError
