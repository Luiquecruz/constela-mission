def _min_consumer_issue(producer_kind, producer_issue, forwarding):
    if not forwarding:
        return producer_issue + 3
    return producer_issue + 2 if producer_kind == "LOAD" else producer_issue + 1


def schedule_pipeline(instructions, forwarding):
    if not instructions:
        return {"total_cycles": 0, "stalls": 0, "cpi": 0.0}

    issue_cycles = []
    for index, instruction in enumerate(instructions):
        issue = 1 if index == 0 else issue_cycles[index - 1] + 1
        sources = instruction["sources"]
        for prior_index in range(index):
            producer = instructions[prior_index]
            if producer["dst"] is not None and producer["dst"] in sources:
                issue = max(issue, _min_consumer_issue(producer["kind"], issue_cycles[prior_index], forwarding))
        issue_cycles.append(issue)

    last_issue = issue_cycles[-1]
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
