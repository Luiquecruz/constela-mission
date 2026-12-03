1. Implement UTF-8 FNV-1a and Murmur3 `fmix32` helpers masked to 32 unsigned bits.
2. Back `BloomFilter` with a `bytearray` of size `ceil(bit_count / 8)` tracking `_set_bits` and `_inserted_count`.
3. Implement `optimal_bloom_params` with `isinstance(..., bool)` validation and math bounds.
