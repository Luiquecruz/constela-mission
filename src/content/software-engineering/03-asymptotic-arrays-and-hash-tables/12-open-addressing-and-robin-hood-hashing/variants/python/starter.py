from typing import Callable


class OpenAddressingTable:
    def __init__(
        self,
        capacity: int,
        strategy: str = "linear",
        hash_fn: Callable[[str], int] | None = None,
    ) -> None:
        # TODO: validate capacity and strategy and initialize storage
        self._capacity = 0

    def insert(self, key: str, value: str) -> dict[str, int]:
        # TODO: insert or update entry via linear or robin-hood probing
        return {"probes": 0, "swaps": 0}

    def get(self, key: str) -> dict[str, bool | str | int | None]:
        # TODO: lookup key skipping tombstones and stopping early when allowed
        return {"found": False, "value": None, "probes": 0}

    def delete(self, key: str) -> bool:
        # TODO: replace matching slot with tombstone marker
        return False

    def stats(self) -> dict[str, int]:
        # TODO: return size, capacity, tombstones, max_probe_distance
        return {"size": 0, "capacity": 0, "tombstones": 0, "max_probe_distance": 0}
