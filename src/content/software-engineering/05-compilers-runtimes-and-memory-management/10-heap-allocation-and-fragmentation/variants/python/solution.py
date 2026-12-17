from __future__ import annotations


def _is_int(value: object) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


class HeapAllocator:
    def __init__(
        self,
        total_bytes: int,
        alignment_bytes: int = 8,
        strategy: str = "first-fit",
    ) -> None:
        if (
            not _is_int(alignment_bytes)
            or alignment_bytes < 8
            or alignment_bytes > 64
            or (alignment_bytes & (alignment_bytes - 1)) != 0
        ):
            raise ValueError("alignment_bytes must be a power of two between 8 and 64")
        if (
            not _is_int(total_bytes)
            or total_bytes < alignment_bytes
            or total_bytes > 100_000_000
            or total_bytes % alignment_bytes != 0
        ):
            raise ValueError("total_bytes must be an integer divisible by alignment_bytes")
        if strategy not in ("first-fit", "best-fit"):
            raise ValueError("strategy must be first-fit or best-fit")

        self._total_bytes = total_bytes
        self._alignment_bytes = alignment_bytes
        self._strategy = strategy
        self._free_list: list[list[int]] = [[0, total_bytes]]
        self._live: dict[int, tuple[int, int, int]] = {}
        self._next_id = 1
        self._used_bytes = 0
        self._internal_waste_total = 0

    def malloc(self, requested_bytes: int) -> dict:
        if not _is_int(requested_bytes) or requested_bytes < 1 or requested_bytes > 100_000_000:
            raise ValueError("requested_bytes must be an integer >= 1")

        align = self._alignment_bytes
        allocated_size = ((requested_bytes + align - 1) // align) * align
        internal_waste = allocated_size - requested_bytes

        chosen_idx = -1
        if self._strategy == "first-fit":
            for i, (_, size) in enumerate(self._free_list):
                if size >= allocated_size:
                    chosen_idx = i
                    break
        else:
            best_size = -1
            for i, (_, size) in enumerate(self._free_list):
                if size >= allocated_size and (best_size == -1 or size < best_size):
                    best_size = size
                    chosen_idx = i

        if chosen_idx == -1:
            return {
                "allocated": False,
                "block_id": None,
                "offset": None,
                "allocated_size": 0,
                "internal_waste": 0,
            }

        target = self._free_list[chosen_idx]
        alloc_offset = target[0]
        if target[1] > allocated_size:
            target[0] += allocated_size
            target[1] -= allocated_size
        else:
            self._free_list.pop(chosen_idx)

        block_id = self._next_id
        self._next_id += 1
        self._live[block_id] = (alloc_offset, allocated_size, internal_waste)
        self._used_bytes += allocated_size
        self._internal_waste_total += internal_waste

        return {
            "allocated": True,
            "block_id": block_id,
            "offset": alloc_offset,
            "allocated_size": allocated_size,
            "internal_waste": internal_waste,
        }

    def free(self, block_id: int) -> None:
        if not _is_int(block_id) or block_id not in self._live:
            raise ValueError("unknown or already-freed block_id")

        offset, allocated_size, internal_waste = self._live.pop(block_id)
        self._used_bytes -= allocated_size
        self._internal_waste_total -= internal_waste

        insert_idx = 0
        while insert_idx < len(self._free_list) and self._free_list[insert_idx][0] < offset:
            insert_idx += 1
        self._free_list.insert(insert_idx, [offset, allocated_size])

        if insert_idx + 1 < len(self._free_list):
            curr = self._free_list[insert_idx]
            nxt = self._free_list[insert_idx + 1]
            if curr[0] + curr[1] == nxt[0]:
                curr[1] += nxt[1]
                self._free_list.pop(insert_idx + 1)

        if insert_idx - 1 >= 0:
            prev = self._free_list[insert_idx - 1]
            curr = self._free_list[insert_idx]
            if prev[0] + prev[1] == curr[0]:
                prev[1] += curr[1]
                self._free_list.pop(insert_idx)

    def stats(self) -> dict:
        free_bytes = self._total_bytes - self._used_bytes
        largest = 0
        for _, size in self._free_list:
            if size > largest:
                largest = size
        ext_ratio = 0.0 if free_bytes == 0 else 1.0 - (largest / free_bytes)
        return {
            "total_bytes": self._total_bytes,
            "used_bytes": self._used_bytes,
            "free_bytes": free_bytes,
            "live_blocks": len(self._live),
            "free_block_count": len(self._free_list),
            "largest_free_block": largest,
            "internal_fragmentation_bytes": self._internal_waste_total,
            "external_fragmentation_ratio": ext_ratio,
        }
