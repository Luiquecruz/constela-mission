@test("updates zero and negative flags on arithmetic results")
def _():
    zero_result = mod.run_register_machine(
        [
            {"opcode": "MOV", "dst": "R0", "value": 5},
            {"opcode": "MOV", "dst": "R1", "value": 5},
            {"opcode": "SUB", "dst": "R2", "src_a": "R0", "src_b": "R1"},
            {"opcode": "HALT"},
        ],
        10,
    )
    assert zero_result["registers"]["R2"] == 0
    assert zero_result["flags"] == {"zero": True, "negative": False, "carry": False, "overflow": False}
    assert zero_result["steps"] == 4

    neg_result = mod.run_register_machine(
        [
            {"opcode": "MOV", "dst": "R0", "value": 3},
            {"opcode": "MOV", "dst": "R1", "value": 8},
            {"opcode": "SUB", "dst": "R2", "src_a": "R0", "src_b": "R1"},
            {"opcode": "MOV", "dst": "R3", "value": 250},
        ],
        10,
    )
    assert neg_result["registers"]["R2"] == -5
    assert neg_result["registers"]["R3"] == -6
    assert neg_result["flags"] == {"zero": False, "negative": True, "carry": True, "overflow": False}


@test("sets carry and overflow flags independently on eight-bit wraparound")
def _():
    carry_only = mod.run_register_machine(
        [
            {"opcode": "MOV", "dst": "R0", "value": -1},
            {"opcode": "MOV", "dst": "R1", "value": 2},
            {"opcode": "ADD", "dst": "R2", "src_a": "R0", "src_b": "R1"},
        ],
        10,
    )
    assert carry_only["registers"]["R2"] == 1
    assert carry_only["flags"] == {"zero": False, "negative": False, "carry": True, "overflow": False}

    overflow_only = mod.run_register_machine(
        [
            {"opcode": "MOV", "dst": "R0", "value": 100},
            {"opcode": "MOV", "dst": "R1", "value": 50},
            {"opcode": "ADD", "dst": "R2", "src_a": "R0", "src_b": "R1"},
        ],
        10,
    )
    assert overflow_only["registers"]["R2"] == -106
    assert overflow_only["flags"] == {"zero": False, "negative": True, "carry": False, "overflow": True}

    both_flags = mod.run_register_machine(
        [
            {"opcode": "MOV", "dst": "R0", "value": -100},
            {"opcode": "MOV", "dst": "R1", "value": -50},
            {"opcode": "ADD", "dst": "R2", "src_a": "R0", "src_b": "R1"},
        ],
        10,
    )
    assert both_flags["registers"]["R2"] == 106
    assert both_flags["flags"] == {"zero": False, "negative": False, "carry": True, "overflow": True}


@test("compares operands without mutating destination registers")
def _():
    equal_branch = mod.run_register_machine(
        [
            {"opcode": "MOV", "dst": "R0", "value": 7},
            {"opcode": "MOV", "dst": "R1", "value": 7},
            {"opcode": "CMP", "src_a": "R0", "src_b": "R1"},
            {"opcode": "JEQ", "target": 5},
            {"opcode": "MOV", "dst": "R2", "value": 99},
            {"opcode": "HALT"},
        ],
        10,
    )
    assert equal_branch["registers"] == {"R0": 7, "R1": 7, "R2": 0, "R3": 0}
    assert equal_branch["flags"]["zero"] is True
    assert equal_branch["steps"] == 5


# beginner mistake: testing negative alone instead of negative != overflow for signed less-than
@test("branches accurately on signed less-than even when subtraction overflows")
def _():
    neg_less_than_pos = mod.run_register_machine(
        [
            {"opcode": "MOV", "dst": "R0", "value": -100},
            {"opcode": "MOV", "dst": "R1", "value": 50},
            {"opcode": "CMP", "src_a": "R0", "src_b": "R1"},
            {"opcode": "JLT", "target": 6},
            {"opcode": "MOV", "dst": "R2", "value": 99},
            {"opcode": "HALT"},
            {"opcode": "MOV", "dst": "R2", "value": 1},
            {"opcode": "HALT"},
        ],
        20,
    )
    assert neg_less_than_pos["registers"]["R2"] == 1
    assert neg_less_than_pos["flags"] == {"zero": False, "negative": False, "carry": False, "overflow": True}

    pos_not_less_than_neg = mod.run_register_machine(
        [
            {"opcode": "MOV", "dst": "R0", "value": 100},
            {"opcode": "MOV", "dst": "R1", "value": -50},
            {"opcode": "CMP", "src_a": "R0", "src_b": "R1"},
            {"opcode": "JLT", "target": 6},
            {"opcode": "MOV", "dst": "R2", "value": 99},
            {"opcode": "HALT"},
            {"opcode": "MOV", "dst": "R2", "value": 1},
            {"opcode": "HALT"},
        ],
        20,
    )
    assert pos_not_less_than_neg["registers"]["R2"] == 99
    assert pos_not_less_than_neg["flags"] == {"zero": False, "negative": True, "carry": True, "overflow": True}


@test("stops with an error when the step budget is exceeded")
async def _():
    await capture_error(
        lambda: mod.run_register_machine(
            [
                {"opcode": "MOV", "dst": "R0", "value": 1},
                {"opcode": "CMP", "src_a": "R0", "src_b": "R0"},
                {"opcode": "JEQ", "target": 1},
            ],
            4,
        )
    )
    await capture_error(lambda: mod.run_register_machine([{"opcode": "NOP"}], 5))
    await capture_error(lambda: mod.run_register_machine([{"opcode": "MOV", "dst": "R4", "value": 1}], 5))
    await capture_error(lambda: mod.run_register_machine([{"opcode": "JEQ", "target": 99}], 5))
