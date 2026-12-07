@test("loads immediate values and computes arithmetic in registers")
def _():
    result = mod.execute_program(
        [
            {"opcode": "LOAD", "dst": "R0", "value": 12},
            {"opcode": "LOAD", "dst": "R1", "value": 5},
            {"opcode": "ADD", "dst": "R2", "src_a": "R0", "src_b": "R1"},
            {"opcode": "SUB", "dst": "R3", "src_a": "R0", "src_b": "R1"},
            {"opcode": "HALT"},
        ],
        10,
    )
    assert result["registers"] == {"R0": 12, "R1": 5, "R2": 17, "R3": 7}
    assert result["cycles"] == 5


@test("runs a countdown loop until the zero jump terminates it")
def _():
    result = mod.execute_program(
        [
            {"opcode": "LOAD", "dst": "R0", "value": 3},
            {"opcode": "LOAD", "dst": "R1", "value": 1},
            {"opcode": "LOAD", "dst": "R2", "value": 0},
            {"opcode": "JZ", "src_a": "R0", "target": 7},
            {"opcode": "ADD", "dst": "R2", "src_a": "R2", "src_b": "R1"},
            {"opcode": "SUB", "dst": "R0", "src_a": "R0", "src_b": "R1"},
            {"opcode": "JZ", "src_a": "R3", "target": 3},
            {"opcode": "HALT"},
        ],
        50,
    )
    assert result["registers"] == {"R0": 0, "R1": 1, "R2": 3, "R3": 0}
    assert result["cycles"] == 17


# beginner mistake: jumping unconditionally instead of checking whether the source register equals zero
@test("branches to the target address only when the source register is zero")
def _():
    not_zero = mod.execute_program(
        [
            {"opcode": "LOAD", "dst": "R0", "value": 5},
            {"opcode": "JZ", "src_a": "R0", "target": 4},
            {"opcode": "LOAD", "dst": "R1", "value": 42},
            {"opcode": "HALT"},
            {"opcode": "LOAD", "dst": "R1", "value": 99},
            {"opcode": "HALT"},
        ],
        10,
    )
    assert not_zero["registers"]["R1"] == 42
    assert not_zero["cycles"] == 4

    is_zero = mod.execute_program(
        [
            {"opcode": "LOAD", "dst": "R0", "value": 0},
            {"opcode": "JZ", "src_a": "R0", "target": 4},
            {"opcode": "LOAD", "dst": "R1", "value": 42},
            {"opcode": "HALT"},
            {"opcode": "LOAD", "dst": "R1", "value": 99},
            {"opcode": "HALT"},
        ],
        10,
    )
    assert is_zero["registers"]["R1"] == 99
    assert is_zero["cycles"] == 4


@test("records the program counter trace for every executed cycle")
def _():
    result = mod.execute_program(
        [
            {"opcode": "LOAD", "dst": "R0", "value": 0},
            {"opcode": "JZ", "src_a": "R0", "target": 3},
            {"opcode": "LOAD", "dst": "R1", "value": 1},
            {"opcode": "HALT"},
        ],
        10,
    )
    assert result["trace"] == [
        {"pc": 0, "opcode": "LOAD"},
        {"pc": 1, "opcode": "JZ"},
        {"pc": 3, "opcode": "HALT"},
    ]
    assert result["cycles"] == 3

    falls_off_end = mod.execute_program([{"opcode": "LOAD", "dst": "R0", "value": 7}], 5)
    assert falls_off_end["registers"]["R0"] == 7
    assert falls_off_end["trace"] == [{"pc": 0, "opcode": "LOAD"}]


@test("stops with an error when execution exceeds the cycle limit")
async def _():
    await capture_error(lambda: mod.execute_program([{"opcode": "LOAD", "dst": "R0", "value": 0}, {"opcode": "JZ", "src_a": "R0", "target": 0}], 4))
    await capture_error(lambda: mod.execute_program([{"opcode": "MUL", "dst": "R0", "src_a": "R1", "src_b": "R2"}], 5))
    await capture_error(lambda: mod.execute_program([{"opcode": "LOAD", "dst": "R9", "value": 1}], 5))
    await capture_error(lambda: mod.execute_program([{"opcode": "JZ", "src_a": "R0", "target": 9}], 5))
