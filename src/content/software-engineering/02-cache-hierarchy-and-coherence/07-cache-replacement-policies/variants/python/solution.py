def simulate_set_replacement(tags: list[int], ways: int, policy: str) -> dict[str, int | list[int]]:
    if not isinstance(tags, list):
        raise ValueError("tags must be a list")
    if isinstance(ways, bool) or not isinstance(ways, int) or ways < 1:
        raise ValueError("ways must be a positive integer")
    if not isinstance(policy, str) or policy not in ("lru", "fifo"):
        raise ValueError("policy must be 'lru' or 'fifo'")

    hits = 0
    misses = 0
    evictions = 0
    resident_tags: list[int] = []

    for tag in tags:
        if isinstance(tag, bool) or not isinstance(tag, int) or tag < 0:
            raise ValueError("each tag must be a non-negative integer")
        if tag in resident_tags:
            hits += 1
            if policy == "lru":
                resident_tags.remove(tag)
                resident_tags.append(tag)
        else:
            misses += 1
            if len(resident_tags) == ways:
                resident_tags.pop(0)
                evictions += 1
            resident_tags.append(tag)

    return {
        "hits": hits,
        "misses": misses,
        "evictions": evictions,
        "resident_tags": resident_tags,
    }
