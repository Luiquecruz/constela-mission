def decode_cache_address(address: int, config: dict[str, int]) -> dict[str, int]:
    # TODO: validate geometry/address and return tag, set_index, offset, set_count
    return {"tag": 0, "set_index": 0, "offset": 0, "set_count": 1}


def detect_set_conflicts(addresses: list[int], config: dict[str, int]) -> dict[str, int | list[int]]:
    # TODO: group distinct tags per set_index and report sets exceeding ways
    return {"max_occupancy": 0, "conflicting_sets": []}
