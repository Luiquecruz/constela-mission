@test("validates nested delimiters and detects mismatches and unclosed frames")
def _():
    assert mod.validate_delimiters("fn(arr[0], {ok: [1, 2]})") == {
        "valid": True,
        "error_index": None,
        "max_depth": 3,
    }
    assert mod.validate_delimiters("([)]") == {"valid": False, "error_index": 2, "max_depth": 2}
    assert mod.validate_delimiters(")[]") == {"valid": False, "error_index": 0, "max_depth": 0}
    assert mod.validate_delimiters("({}") == {"valid": False, "error_index": 3, "max_depth": 2}


# beginner mistake: keeping stale redo entries after a new apply executes following an undo
@test("clears redo branch when applying a new mutation after undo")
def _():
    result = mod.run_undo_redo_history(
        [
            {"type": "apply", "label": "insert-header"},
            {"type": "apply", "label": "add-button"},
            {"type": "undo"},
            {"type": "apply", "label": "add-table"},
            {"type": "redo"},
        ],
        5,
    )
    assert result == {
        "applied": ["insert-header", "add-table"],
        "redo_count": 0,
        "evicted_count": 0,
    }


@test("supports undo redo navigation and evicts oldest frames past max depth")
def _():
    result = mod.run_undo_redo_history(
        [
            {"type": "apply", "label": "c1"},
            {"type": "apply", "label": "c2"},
            {"type": "apply", "label": "c3"},
            {"type": "apply", "label": "c4"},
            {"type": "undo"},
            {"type": "undo"},
            {"type": "redo"},
        ],
        3,
    )
    assert result == {
        "applied": ["c2", "c3"],
        "redo_count": 1,
        "evicted_count": 1,
    }


@test("rejects invalid command payloads, sparse arrays, and invalid max depths")
async def _():
    await capture_error(lambda: mod.validate_delimiters(123))
    await capture_error(lambda: mod.run_undo_redo_history([], 0))
    await capture_error(lambda: mod.run_undo_redo_history([], True))
    await capture_error(lambda: mod.run_undo_redo_history([{"type": "bogus"}], 2))
