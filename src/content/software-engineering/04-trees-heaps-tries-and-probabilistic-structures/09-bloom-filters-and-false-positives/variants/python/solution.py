import math

_MASK32 = 0xFFFFFFFF
_MAX_BITS = 1_000_000
_MAX_HASHES = 16
_MAX_ITEMS = 10_000_000
_LN2 = math.log(2.0)


def _fnv1a_seeded(raw: bytes, seed: int) -> int:
    h = (0x811C9DC5 ^ (seed & _MASK32)) & _MASK32
    for b in raw:
        h = ((h ^ b) * 0x01000193) & _MASK32
    return h


def _fmix32(value: int) -> int:
    h = value & _MASK32
    h ^= h >> 16
    h = (h * 0x85EBCA6B) & _MASK32
    h ^= h >> 13
    h = (h * 0xC2B2AE35) & _MASK32
    h ^= h >> 16
    return h & _MASK32


class BloomFilter:
    def __init__(self, bit_count: int, hash_count: int) -> None:
        if isinstance(bit_count, bool) or not isinstance(bit_count, int) or bit_count < 8 or bit_count > _MAX_BITS:
            raise ValueError("bit_count must be an integer between 8 and 1,000,000")
        if isinstance(hash_count, bool) or not isinstance(hash_count, int) or hash_count < 1 or hash_count > _MAX_HASHES:
            raise ValueError("hash_count must be an integer between 1 and 16")
        self._bit_count = bit_count
        self._hash_count = hash_count
        self._bytes = bytearray(math.ceil(bit_count / 8))
        self._set_bits = 0
        self._inserted_count = 0

    def _pair_hashes(self, key: str) -> tuple[int, int]:
        if not isinstance(key, str):
            raise ValueError("key must be a str")
        raw = key.encode("utf-8")
        h1 = _fmix32(_fnv1a_seeded(raw, 0))
        h2 = _fmix32(_fnv1a_seeded(raw, 0x9E3779B9)) | 1
        return h1, h2

    def add(self, key: str) -> None:
        h1, h2 = self._pair_hashes(key)
        for i in range(self._hash_count):
            bit_idx = (h1 + i * h2) % self._bit_count
            byte_idx = bit_idx // 8
            mask = 1 << (bit_idx % 8)
            if (self._bytes[byte_idx] & mask) == 0:
                self._bytes[byte_idx] |= mask
                self._set_bits += 1
        self._inserted_count += 1

    def might_contain(self, key: str) -> bool:
        h1, h2 = self._pair_hashes(key)
        for i in range(self._hash_count):
            bit_idx = (h1 + i * h2) % self._bit_count
            byte_idx = bit_idx // 8
            mask = 1 << (bit_idx % 8)
            if (self._bytes[byte_idx] & mask) == 0:
                return False
        return True

    def fill_ratio(self) -> float:
        return self._set_bits / self._bit_count

    def estimated_false_positive_rate(self) -> float:
        if self._inserted_count == 0:
            return 0.0
        return (1.0 - math.exp((-self._hash_count * self._inserted_count) / self._bit_count)) ** self._hash_count


def optimal_bloom_params(expected_items: int, target_fp_rate: float) -> dict[str, int]:
    if isinstance(expected_items, bool) or not isinstance(expected_items, int) or expected_items < 1 or expected_items > _MAX_ITEMS:
        raise ValueError("expected_items must be an integer between 1 and 10,000,000")
    if isinstance(target_fp_rate, bool) or not isinstance(target_fp_rate, (int, float)) or not math.isfinite(target_fp_rate):
        raise ValueError("target_fp_rate must be a finite number in (0, 1)")
    rate = float(target_fp_rate)
    if rate <= 0.0 or rate >= 1.0:
        raise ValueError("target_fp_rate must be in (0, 1)")

    bit_count = max(8, math.ceil(-(expected_items * math.log(rate)) / (_LN2 * _LN2)))
    hash_count = max(1, min(_MAX_HASHES, math.floor((bit_count / expected_items) * _LN2 + 0.5)))
    return {"bit_count": bit_count, "hash_count": hash_count}
