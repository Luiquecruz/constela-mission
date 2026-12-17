def validate_delimiters(source: str) -> dict[str, bool | int | None]:
    # TODO: validate (), [], {} nesting and return valid, error_index, and max_depth
    return {"valid": False, "error_index": 0, "max_depth": 0}


def run_undo_redo_history(commands: list[dict], max_depth: int) -> dict[str, list[str] | int]:
    # TODO: simulate bounded undo/redo stacks and clear redo on apply
    return {"applied": [], "redo_count": 0, "evicted_count": 0}
