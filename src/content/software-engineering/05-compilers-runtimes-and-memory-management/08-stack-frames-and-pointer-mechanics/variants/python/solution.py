from __future__ import annotations


def _is_int(value: object) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


class CallStackMachine:
    def __init__(
        self,
        stack_top_address: int,
        max_bytes: int,
        alignment_bytes: int = 16,
    ) -> None:
        if (
            not _is_int(alignment_bytes)
            or alignment_bytes < 8
            or alignment_bytes > 64
            or (alignment_bytes & (alignment_bytes - 1)) != 0
        ):
            raise ValueError("alignment_bytes must be a power of two between 8 and 64")
        if not _is_int(max_bytes) or max_bytes < 16 or max_bytes > 100_000_000:
            raise ValueError("max_bytes must be an integer between 16 and 100,000,000")
        if not _is_int(stack_top_address) or stack_top_address < max_bytes:
            raise ValueError("stack_top_address must be an integer >= max_bytes")

        self._max_bytes = max_bytes
        self._alignment_bytes = alignment_bytes
        self._sp = stack_top_address
        self._fp = stack_top_address
        self._used_bytes = 0
        self._peak_used_bytes = 0
        self._peak_depth = 0
        self._frames: list[dict] = []

    def push_frame(self, function_name: str, locals_bytes: int, return_address: int) -> dict:
        if not isinstance(function_name, str) or len(function_name.strip()) == 0:
            raise ValueError("function_name must be a non-empty string")
        if not _is_int(locals_bytes) or locals_bytes < 0 or locals_bytes > self._max_bytes:
            raise ValueError("locals_bytes must be a non-negative integer")
        if not _is_int(return_address) or return_address < 0:
            raise ValueError("return_address must be a non-negative integer")

        align = self._alignment_bytes
        frame_size_bytes = ((16 + locals_bytes + align - 1) // align) * align
        if self._used_bytes + frame_size_bytes > self._max_bytes:
            raise ValueError("Stack overflow: frame exceeds remaining stack capacity")

        frame = {
            "function_name": function_name,
            "locals_bytes": locals_bytes,
            "return_address": return_address,
            "frame_size_bytes": frame_size_bytes,
            "saved_fp": self._fp,
            "frame_pointer": self._sp - 16,
            "stack_pointer": self._sp - frame_size_bytes,
        }

        self._fp = frame["frame_pointer"]
        self._sp = frame["stack_pointer"]
        self._used_bytes += frame_size_bytes
        self._frames.append(frame)

        if self._used_bytes > self._peak_used_bytes:
            self._peak_used_bytes = self._used_bytes
        if len(self._frames) > self._peak_depth:
            self._peak_depth = len(self._frames)

        return dict(frame)

    def pop_frame(self) -> dict:
        if len(self._frames) == 0:
            raise ValueError("Stack underflow: no active frames to pop")
        popped = self._frames.pop()
        self._sp = popped["stack_pointer"] + popped["frame_size_bytes"]
        self._fp = popped["saved_fp"]
        self._used_bytes -= popped["frame_size_bytes"]
        return dict(popped)

    def snapshot(self) -> dict:
        return {
            "stack_pointer": self._sp,
            "frame_pointer": self._fp,
            "depth": len(self._frames),
            "used_bytes": self._used_bytes,
            "peak_used_bytes": self._peak_used_bytes,
            "peak_depth": self._peak_depth,
            "frames": [dict(f) for f in self._frames],
        }
