Implement two functions modeling set-associative address decoding and conflict detection in Python:

1. `decode_cache_address(address: int, config: dict[str, int]) -> dict[str, int]`
   - `config` has integer keys `"cache_size_bytes"`, `"line_size_bytes"`, and `"ways"`.
   - Validates non-negative integer `address` (rejecting booleans) and positive power-of-two geometry with `cache_size_bytes >= line_size_bytes * ways`, raising `ValueError` on invalid input.
   - Returns `{"tag": tag, "set_index": set_index, "offset": offset, "set_count": set_count}` using `set_count = cache_size_bytes // (line_size_bytes * ways)`, `line_index = address // line_size_bytes`, `offset = address % line_size_bytes`, `set_index = line_index % set_count`, and `tag = line_index // set_count`.

2. `detect_set_conflicts(addresses: list[int], config: dict[str, int]) -> dict[str, int | list[int]]`
   - Decodes each address in `addresses`, tracking the set of **distinct** `tag` values per `set_index`.
   - Returns `{"max_occupancy": max_occupancy, "conflicting_sets": conflicting_sets}` where `conflicting_sets` is sorted ascending for all sets whose distinct tag count strictly exceeds `config["ways"]` (`0` and `[]` for empty `addresses`).
