def schedule_pipeline(instructions, forwarding):
    if not instructions:
        return {"total_cycles": 0, "stalls": 0, "cpi": 0.0}

    # TODO: compute each instruction's issue cycle accounting for RAW dependencies and forwarding
    last_issue = len(instructions)
    total_cycles = last_issue + 3
    stalls = last_issue - len(instructions)
    return {
        "total_cycles": total_cycles,
        "stalls": stalls,
        "cpi": total_cycles / len(instructions),
    }


if __name__ == "__main__":
    print(
        schedule_pipeline(
            [
                {"kind": "LOAD", "dst": "R1", "sources": []},
                {"kind": "ALU", "dst": "R2", "sources": ["R1", "R0"]},
            ],
            True,
        )
    )
