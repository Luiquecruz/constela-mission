from collections import deque

_MAX_DEPTH = 100_000
_MATCHING_OPENER = {")": "(", "]": "[", "}": "{"}


def validate_delimiters(source: str) -> dict[str, bool | int | None]:
    if not isinstance(source, str):
        raise ValueError("source must be a str")

    stack: list[str] = []
    max_depth = 0

    for idx, ch in enumerate(source):
        if ch in ("(", "[", "{"):
            stack.append(ch)
            if len(stack) > max_depth:
                max_depth = len(stack)
        elif ch in _MATCHING_OPENER:
            if not stack or stack.pop() != _MATCHING_OPENER[ch]:
                return {"valid": False, "error_index": idx, "max_depth": max_depth}

    if stack:
        return {"valid": False, "error_index": len(source), "max_depth": max_depth}
    return {"valid": True, "error_index": None, "max_depth": max_depth}


def run_undo_redo_history(commands: list[dict], max_depth: int) -> dict[str, list[str] | int]:
    if not isinstance(commands, list):
        raise ValueError("commands must be a list")
    if isinstance(max_depth, bool) or not isinstance(max_depth, int) or max_depth < 1 or max_depth > _MAX_DEPTH:
        raise ValueError("max_depth must be an integer between 1 and 100,000")

    undo_stack: deque[str] = deque()
    redo_stack: list[str] = []
    evicted_count = 0

    for cmd in commands:
        if not isinstance(cmd, dict):
            raise ValueError("command must be a dict")
        cmd_type = cmd.get("type")
        if cmd_type == "apply":
            label = cmd.get("label")
            if not isinstance(label, str):
                raise ValueError("apply command requires string label")
            undo_stack.append(label)
            if len(undo_stack) > max_depth:
                undo_stack.popleft()
                evicted_count += 1
            redo_stack.clear()
        elif cmd_type == "undo":
            if undo_stack:
                redo_stack.append(undo_stack.pop())
        elif cmd_type == "redo":
            if redo_stack:
                undo_stack.append(redo_stack.pop())
        else:
            raise ValueError("unknown command type")

    return {
        "applied": list(undo_stack),
        "redo_count": len(redo_stack),
        "evicted_count": evicted_count,
    }
