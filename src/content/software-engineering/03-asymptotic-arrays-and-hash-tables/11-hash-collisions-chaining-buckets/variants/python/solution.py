_MASK32 = 0xFFFFFFFF
_MAX_BUCKETS = 100_000


def _fnv1a_32(key: str) -> int:
    h = 0x811C9DC5
    for b in key.encode("utf-8"):
        h = ((h ^ b) * 0x01000193) & _MASK32
    return h


class ChainingHashTable:
    def __init__(self, bucket_count: int) -> None:
        if isinstance(bucket_count, bool) or not isinstance(bucket_count, int) or bucket_count < 1 or bucket_count > _MAX_BUCKETS:
            raise ValueError("bucket_count must be an integer between 1 and 100,000")
        self._bucket_count = bucket_count
        self._buckets: dict[int, list[list[str]]] = {}
        self._size = 0

    def _bucket_index(self, key: str) -> int:
        if not isinstance(key, str):
            raise ValueError("key must be a str")
        return _fnv1a_32(key) % self._bucket_count

    def set(self, key: str, value: str) -> int:
        idx = self._bucket_index(key)
        if not isinstance(value, str):
            raise ValueError("value must be a str")

        chain = self._buckets.get(idx)
        if chain is None:
            self._buckets[idx] = [[key, value]]
            self._size += 1
            return 0

        for pos, entry in enumerate(chain):
            if entry[0] == key:
                entry[1] = value
                return pos + 1

        comparisons = len(chain)
        chain.append([key, value])
        self._size += 1
        return comparisons

    def get(self, key: str) -> dict[str, bool | str | int | None]:
        idx = self._bucket_index(key)
        chain = self._buckets.get(idx)
        if chain is None:
            return {"found": False, "value": None, "comparisons": 0}

        for pos, entry in enumerate(chain):
            if entry[0] == key:
                return {"found": True, "value": entry[1], "comparisons": pos + 1}
        return {"found": False, "value": None, "comparisons": len(chain)}

    def delete(self, key: str) -> bool:
        idx = self._bucket_index(key)
        chain = self._buckets.get(idx)
        if chain is None:
            return False

        for pos, entry in enumerate(chain):
            if entry[0] == key:
                chain.pop(pos)
                if not chain:
                    del self._buckets[idx]
                self._size -= 1
                return True
        return False

    def stats(self) -> dict[str, int | float]:
        max_chain = max((len(c) for c in self._buckets.values()), default=0)
        return {
            "size": self._size,
            "bucket_count": self._bucket_count,
            "load_factor": self._size / self._bucket_count,
            "max_chain_length": max_chain,
            "non_empty_buckets": len(self._buckets),
        }
