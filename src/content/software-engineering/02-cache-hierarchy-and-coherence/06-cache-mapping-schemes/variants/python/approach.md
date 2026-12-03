1. Write validation helpers checking integer types (excluding `bool`), positive powers of two for cache geometry, and `cache_size_bytes >= line_size_bytes * ways`.
2. In `decode_cache_address`, compute `set_count`, `line_index`, `offset`, `set_index`, and `tag` with integer division and modulo.
3. In `detect_set_conflicts`, group unique tags per `set_index` using a dictionary of sets.
4. Compute `max_occupancy` across observed sets and return sorted set indices where `len(tags) > config["ways"]`.
