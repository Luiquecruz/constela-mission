Implement a bit-packed `BloomFilter` and `optimal_bloom_params` calculator in Python:

- Double hashing over UTF-8 bytes: `h1 = _fmix32(_fnv1a32(bytes, 0))`, `h2 = _fmix32(_fnv1a32(bytes, 0x9e3779b9)) | 1`; probe index `(h1 + i * h2) % bit_count`.
- `BloomFilter(bit_count: int, hash_count: int)`:
  - Validates `8 <= bit_count <= 1_000_000` and `1 <= hash_count <= 16` (rejecting `bool`), backed by `bytearray(math.ceil(bit_count / 8))`.
  - `add(key: str) -> None`: rejects non-`str` keys, sets all `hash_count` bits, increments `inserted_count` (every call, including repeats), and increments `set_bits` only for newly flipped bits.
  - `might_contain(key: str) -> bool`: rejects non-`str` keys; returns `True` only when every probed bit is `1`.
  - `fill_ratio() -> float`: returns `set_bits / bit_count`.
  - `estimated_false_positive_rate() -> float`: returns `0.0` when `inserted_count == 0`, otherwise `(1.0 - math.exp((-hash_count * inserted_count) / bit_count)) ** hash_count`.
- `optimal_bloom_params(expected_items: int, target_fp_rate: float) -> dict[str, int]`:
  - Validates integer `1 <= expected_items <= 10_000_000` (rejecting `bool` and `<= 0`) and finite `0.0 < target_fp_rate < 1.0` (rejecting `bool`, `<= 0.0`, `>= 1.0`, `NaN`/`Inf`).
  - Returns `{"bit_count", "hash_count"}` with `bit_count = max(8, math.ceil(-(expected_items * math.log(target_fp_rate)) / (math.log(2) ** 2)))` and `hash_count = max(1, min(16, math.floor((bit_count / expected_items) * math.log(2) + 0.5)))`.
