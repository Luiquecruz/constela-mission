class BloomFilter:
    def __init__(self, bit_count: int, hash_count: int) -> None:
        # TODO: validate bit_count (8..1_000_000) and hash_count (1..16) and allocate bytearray
        self._bit_count = 8

    def add(self, key: str) -> None:
        # TODO: set all hash_count probe bits and update counts
        pass

    def might_contain(self, key: str) -> bool:
        # TODO: return True only if all hash_count probe bits are 1
        return False

    def fill_ratio(self) -> float:
        return 0.0

    def estimated_false_positive_rate(self) -> float:
        return 0.0


def optimal_bloom_params(expected_items: int, target_fp_rate: float) -> dict[str, int]:
    # TODO: compute optimal bit_count and clamped hash_count
    return {"bit_count": 8, "hash_count": 1}
