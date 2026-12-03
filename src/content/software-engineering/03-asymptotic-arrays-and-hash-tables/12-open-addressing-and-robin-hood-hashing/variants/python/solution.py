from typing import Callable

_MASK32 = 0xFFFFFFFF
_MAX_CAPACITY = 100_000
_TOMBSTONE = ("tombstone",)


def _default_fnv1a_32(key: str) -> int:
    h = 0x811C9DC5
    for b in key.encode("utf-8"):
        h = ((h ^ b) * 0x01000193) & _MASK32
    return h


class OpenAddressingTable:
    def __init__(
        self,
        capacity: int,
        strategy: str = "linear",
        hash_fn: Callable[[str], int] | None = None,
    ) -> None:
        if isinstance(capacity, bool) or not isinstance(capacity, int) or capacity < 1 or capacity > _MAX_CAPACITY:
            raise ValueError("capacity must be an integer between 1 and 100,000")
        if strategy not in ("linear", "robin-hood"):
            raise ValueError("strategy must be 'linear' or 'robin-hood'")
        if hash_fn is not None and not callable(hash_fn):
            raise ValueError("hash_fn must be callable")
        self._capacity = capacity
        self._strategy = strategy
        self._hash_fn = _default_fnv1a_32 if hash_fn is None else hash_fn
        self._slots: dict[int, tuple] = {}
        self._size = 0
        self._tombstones = 0
        self._has_reused_tombstone = False

    def _home_index(self, key: str) -> int:
        if not isinstance(key, str):
            raise ValueError("key must be a str")
        raw = self._hash_fn(key)
        if isinstance(raw, bool) or not isinstance(raw, int):
            raise ValueError("hash_fn must return an int")
        return (raw & _MASK32) % self._capacity

    def _probe_existing(self, key: str) -> tuple[bool, int, int, int | None, int]:
        home = self._home_index(key)
        first_tombstone: int | None = None

        for dist in range(self._capacity):
            idx = (home + dist) % self._capacity
            slot = self._slots.get(idx)
            probes = dist + 1

            if slot is None:
                return (False, idx, probes, first_tombstone, idx)
            if slot is _TOMBSTONE:
                if first_tombstone is None:
                    first_tombstone = idx
                continue
            slot_key, _, slot_psl = slot[1], slot[2], slot[3]
            if slot_key == key:
                return (True, idx, probes, first_tombstone, idx)
            if self._strategy == "robin-hood" and not self._has_reused_tombstone and slot_psl < dist:
                return (False, idx, probes, first_tombstone, idx)

        return (False, -1, self._capacity, first_tombstone, -1)

    def insert(self, key: str, value: str) -> dict[str, int]:
        if not isinstance(value, str):
            raise ValueError("value must be a str")

        found, slot_idx, probes, first_tomb, stop_idx = self._probe_existing(key)
        if found:
            existing = self._slots[slot_idx]
            self._slots[slot_idx] = ("occupied", key, value, existing[3])
            return {"probes": probes, "swaps": 0}

        if self._size == self._capacity:
            raise ValueError("hash table is full")

        home = self._home_index(key)
        if self._strategy == "linear":
            target = first_tomb if first_tomb is not None else stop_idx
            if self._slots.get(target) is _TOMBSTONE:
                self._tombstones -= 1
            psl = (target - home) % self._capacity
            self._slots[target] = ("occupied", key, value, psl)
            self._size += 1
            return {"probes": probes, "swaps": 0}

        cur_key, cur_val, cur_dist = key, value, 0
        cur_idx = home
        rh_probes = 0
        swaps = 0

        for _ in range(self._capacity):
            rh_probes += 1
            slot = self._slots.get(cur_idx)
            if slot is None or slot is _TOMBSTONE:
                if slot is _TOMBSTONE:
                    self._tombstones -= 1
                    self._has_reused_tombstone = True
                self._slots[cur_idx] = ("occupied", cur_key, cur_val, cur_dist)
                self._size += 1
                return {"probes": rh_probes, "swaps": swaps}

            _, d_key, d_val, d_psl = slot
            if d_psl < cur_dist:
                self._slots[cur_idx] = ("occupied", cur_key, cur_val, cur_dist)
                cur_key, cur_val, cur_dist = d_key, d_val, d_psl + 1
                swaps += 1
            else:
                cur_dist += 1

            cur_idx = (cur_idx + 1) % self._capacity

        raise RuntimeError("unable to insert entry")

    def get(self, key: str) -> dict[str, bool | str | int | None]:
        found, slot_idx, probes, _, _ = self._probe_existing(key)
        if not found:
            return {"found": False, "value": None, "probes": probes}
        return {"found": True, "value": self._slots[slot_idx][2], "probes": probes}

    def delete(self, key: str) -> bool:
        found, slot_idx, _, _, _ = self._probe_existing(key)
        if not found:
            return False
        self._slots[slot_idx] = _TOMBSTONE
        self._tombstones += 1
        self._size -= 1
        return True

    def stats(self) -> dict[str, int]:
        max_psl = max((slot[3] for slot in self._slots.values() if slot is not _TOMBSTONE), default=0)
        return {
            "size": self._size,
            "capacity": self._capacity,
            "tombstones": self._tombstones,
            "max_probe_distance": max_psl,
        }
