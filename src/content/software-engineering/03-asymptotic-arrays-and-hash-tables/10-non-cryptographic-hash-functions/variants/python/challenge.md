Implement three unsigned 32-bit non-cryptographic hashing helpers in Python:

1. `fnv1a_32(text: str) -> int`
   - Rejects non-`str` inputs.
   - Encodes `text` to UTF-8 bytes and computes 32-bit unsigned FNV-1a (`0x811c9dc5`, multiply by `0x01000193`, mask `& 0xFFFFFFFF`).

2. `avalanche_mix_32(value: int) -> int`
   - Rejects `bool` or integers outside `0..0xFFFFFFFF`.
   - Applies Murmur3 `fmix32` with `& 0xFFFFFFFF` masking after shifts and multiplications (`0x85ebca6b`, `0xc2b2ae35`).

3. `measure_bucket_distribution(keys: list[str], bucket_count: int, use_avalanche: bool = True) -> dict`
   - Returns `{"bucket_counts", "max_bucket_load", "empty_buckets", "collision_count"}`.
   - Validates `keys` is a list of `str`, `1 <= bucket_count <= 100_000` (not `bool`), and `isinstance(use_avalanche, bool)`.
