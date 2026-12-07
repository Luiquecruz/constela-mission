from __future__ import annotations

from collections import OrderedDict
import math

_MAX_CAPACITY = 100_000
_MAX_BITS = 1_000_000
_MAX_HASHES = 16


def _is_valid_int(value: object, low: int, high: int) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and low <= value <= high


def _fnv1a32_seeded(raw: bytes, seed: int) -> int:
    h = (0x811C9DC5 ^ (seed & 0xFFFFFFFF)) & 0xFFFFFFFF
    for byte in raw:
        h ^= byte
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h


def _fmix32(value: int) -> int:
    h = value & 0xFFFFFFFF
    h ^= h >> 16
    h = (h * 0x85EBCA6B) & 0xFFFFFFFF
    h ^= h >> 13
    h = (h * 0xC2B2AE35) & 0xFFFFFFFF
    h ^= h >> 16
    return h


class BloomLruCache:
    def __init__(self, config: dict, backing_store: dict[str, str]) -> None:
        if not isinstance(config, dict):
            raise ValueError("config must be a dict")
        capacity = config.get("capacity")
        bit_count = config.get("bit_count")
        hash_count = config.get("hash_count")

        if not _is_valid_int(capacity, 1, _MAX_CAPACITY):
            raise ValueError("capacity must be an int between 1 and 100,000")
        if not _is_valid_int(bit_count, 8, _MAX_BITS):
            raise ValueError("bit_count must be an int between 8 and 1,000,000")
        if not _is_valid_int(hash_count, 1, _MAX_HASHES):
            raise ValueError("hash_count must be an int between 1 and 16")
        if not isinstance(backing_store, dict):
            raise ValueError("backing_store must be a dict")

        self._capacity: int = capacity
        self._bit_count: int = bit_count
        self._hash_count: int = hash_count
        self._bloom_bytes = bytearray(math.ceil(bit_count / 8))
        self._store: dict[str, str] = {}
        self._lru: OrderedDict[str, str] = OrderedDict()

        self._lru_hits = 0
        self._bloom_rejects = 0
        self._store_reads = 0
        self._false_positives = 0
        self._evictions = 0

        for k, v in backing_store.items():
            if not isinstance(k, str) or not isinstance(v, str):
                raise ValueError("backing_store keys and values must be strings")
            self._store[k] = v
            self._bloom_add(k)

    def _pair_hashes(self, key: str) -> tuple[int, int]:
        if not isinstance(key, str):
            raise ValueError("key must be a str")
        raw = key.encode("utf-8")
        h1 = _fmix32(_fnv1a32_seeded(raw, 0))
        h2 = (_fmix32(_fnv1a32_seeded(raw, 0x9E3779B9)) | 1) & 0xFFFFFFFF
        return h1, h2

    def _bloom_add(self, key: str) -> None:
        h1, h2 = self._pair_hashes(key)
        for i in range(self._hash_count):
            bit_index = (h1 + i * h2) % self._bit_count
            self._bloom_bytes[bit_index >> 3] |= 1 << (bit_index & 7)

    def _bloom_might_contain(self, key: str) -> bool:
        h1, h2 = self._pair_hashes(key)
        for i in range(self._hash_count):
            bit_index = (h1 + i * h2) % self._bit_count
            if (self._bloom_bytes[bit_index >> 3] & (1 << (bit_index & 7))) == 0:
                return False
        return True

    def _upsert_lru(self, key: str, value: str) -> None:
        if key in self._lru:
            self._lru[key] = value
            self._lru.move_to_end(key, last=True)
            return
        if len(self._lru) >= self._capacity:
            self._lru.popitem(last=False)
            self._evictions += 1
        self._lru[key] = value

    def get(self, key: str) -> dict:
        if not isinstance(key, str):
            raise ValueError("key must be a str")

        if key in self._lru:
            value = self._lru[key]
            self._lru.move_to_end(key, last=True)
            self._lru_hits += 1
            return {"found": True, "value": value, "source": "lru"}

        if not self._bloom_might_contain(key):
            self._bloom_rejects += 1
            return {"found": False, "value": None, "source": "bloom-reject"}

        self._store_reads += 1
        if key in self._store:
            value = self._store[key]
            self._upsert_lru(key, value)
            return {"found": True, "value": value, "source": "store"}

        self._false_positives += 1
        return {"found": False, "value": None, "source": "false-positive-miss"}

    def put(self, key: str, value: str) -> None:
        if not isinstance(key, str) or not isinstance(value, str):
            raise ValueError("key and value must be strings")
        self._store[key] = value
        self._bloom_add(key)
        self._upsert_lru(key, value)

    def stats(self) -> dict:
        return {
            "lru_size": len(self._lru),
            "capacity": self._capacity,
            "lru_hits": self._lru_hits,
            "bloom_rejects": self._bloom_rejects,
            "store_reads": self._store_reads,
            "false_positives": self._false_positives,
            "evictions": self._evictions,
        }
