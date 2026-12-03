class ChainingHashTable:
    def __init__(self, bucket_count: int) -> None:
        # TODO: validate bucket_count (1..100_000) and initialize lazy buckets
        self._bucket_count = 0

    def set(self, key: str, value: str) -> int:
        # TODO: upsert (key, value) in target bucket and return comparisons count
        return 0

    def get(self, key: str) -> dict[str, bool | str | int | None]:
        # TODO: lookup key in bucket chain and return found, value, comparisons
        return {"found": False, "value": None, "comparisons": 0}

    def delete(self, key: str) -> bool:
        # TODO: remove key from bucket chain if present
        return False

    def stats(self) -> dict[str, int | float]:
        # TODO: return size, bucket_count, load_factor, max_chain_length, non_empty_buckets
        return {
            "size": 0,
            "bucket_count": 0,
            "load_factor": 0.0,
            "max_chain_length": 0,
            "non_empty_buckets": 0,
        }
