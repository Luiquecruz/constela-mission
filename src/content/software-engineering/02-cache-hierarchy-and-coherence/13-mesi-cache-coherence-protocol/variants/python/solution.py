def simulate_mesi(core_count: int, ops: list[dict]) -> dict:
    if isinstance(core_count, bool) or not isinstance(core_count, int) or core_count < 1:
        raise ValueError("core_count must be a positive integer")
    if not isinstance(ops, list):
        raise ValueError("ops must be a list")

    states = ["I"] * core_count
    invalidations = 0
    writebacks = 0
    bus_transactions = 0

    for step in ops:
        if not isinstance(step, dict):
            raise ValueError("each op must be a dict")
        core = step.get("core")
        op = step.get("op")
        if isinstance(core, bool) or not isinstance(core, int) or core < 0 or core >= core_count:
            raise ValueError("core index out of range")
        if not isinstance(op, str) or op not in ("read", "write"):
            raise ValueError("op must be 'read' or 'write'")

        current = states[core]
        if op == "read":
            if current != "I":
                continue
            bus_transactions += 1
            has_peer = False
            for o in range(core_count):
                if o == core or states[o] == "I":
                    continue
                has_peer = True
                if states[o] == "M":
                    writebacks += 1
                    states[o] = "S"
                elif states[o] == "E":
                    states[o] = "S"
            states[core] = "S" if has_peer else "E"
        else:
            if current == "M":
                continue
            if current == "E":
                states[core] = "M"
                continue
            bus_transactions += 1
            for o in range(core_count):
                if o == core or states[o] == "I":
                    continue
                if states[o] == "M":
                    writebacks += 1
                states[o] = "I"
                invalidations += 1
            states[core] = "M"

    return {
        "states": states,
        "invalidations": invalidations,
        "writebacks": writebacks,
        "bus_transactions": bus_transactions,
    }
