@test("evaluates arithmetic expressions and locals on the stack machine")
def _():
    out = mod.execute_stack_vm(
        [
            {"op": "PUSH", "value": 6},
            {"op": "STORE", "slot": 0},
            {"op": "LOAD", "slot": 0},
            {"op": "PUSH", "value": 4},
            {"op": "PUSH", "value": 2},
            {"op": "ADD"},
            {"op": "MUL"},
            {"op": "HALT"},
        ],
        {"local_count": 2, "max_steps": 100},
    )

    assert out == {
        "result": 36,
        "steps": 8,
        "stack_ops": 11,
        "max_stack_depth": 3,
        "locals": [6, 0],
    }


# beginner mistake: popping stack operands in reversed order for subtraction
@test("preserves operand order for subtraction on the stack machine")
def _():
    out = mod.execute_stack_vm(
        [
            {"op": "PUSH", "value": 20},
            {"op": "PUSH", "value": 5},
            {"op": "SUB"},
            {"op": "HALT"},
        ],
        {"local_count": 1, "max_steps": 50},
    )

    assert out["result"] == 15
    assert out["steps"] == 4


@test("runs counted loops on the register machine with fewer dispatch steps")
def _():
    stack_loop = mod.execute_stack_vm(
        [
            {"op": "PUSH", "value": 0},
            {"op": "STORE", "slot": 0},
            {"op": "PUSH", "value": 4},
            {"op": "STORE", "slot": 1},
            {"op": "PUSH", "value": 1},
            {"op": "STORE", "slot": 2},
            {"op": "LOAD", "slot": 1},
            {"op": "JZ", "target": 17},
            {"op": "LOAD", "slot": 0},
            {"op": "LOAD", "slot": 1},
            {"op": "ADD"},
            {"op": "STORE", "slot": 0},
            {"op": "LOAD", "slot": 1},
            {"op": "LOAD", "slot": 2},
            {"op": "SUB"},
            {"op": "STORE", "slot": 1},
            {"op": "JMP", "target": 6},
            {"op": "LOAD", "slot": 0},
            {"op": "HALT"},
        ],
        {"local_count": 3, "max_steps": 200},
    )

    reg_loop = mod.execute_register_vm(
        [
            {"op": "MOVI", "dst": 0, "value": 0},
            {"op": "MOVI", "dst": 1, "value": 4},
            {"op": "MOVI", "dst": 2, "value": 1},
            {"op": "JZ", "reg": 1, "target": 7},
            {"op": "ADD", "dst": 0, "src1": 0, "src2": 1},
            {"op": "SUB", "dst": 1, "src1": 1, "src2": 2},
            {"op": "JMP", "target": 3},
            {"op": "HALT", "reg": 0},
        ],
        {"register_count": 4, "max_steps": 200},
    )

    assert stack_loop["result"] == 10
    assert reg_loop["result"] == 10
    assert reg_loop["steps"] == 21
    assert reg_loop["steps"] < stack_loop["steps"]
    assert reg_loop["register_writes"] == 11


@test("rejects stack underflow, bad register indexes, and step limit overruns")
async def _():
    await capture_error(
        lambda: mod.execute_stack_vm([{"op": "ADD"}, {"op": "HALT"}], {"local_count": 1, "max_steps": 10})
    )
    await capture_error(
        lambda: mod.execute_stack_vm([{"op": "JMP", "target": 0}], {"local_count": 1, "max_steps": 5})
    )
    await capture_error(
        lambda: mod.execute_register_vm(
            [{"op": "MOVI", "dst": 4, "value": 1}, {"op": "HALT"}],
            {"register_count": 2, "max_steps": 10},
        )
    )
    await capture_error(
        lambda: mod.execute_register_vm(
            [{"op": "MOVI", "dst": 0, "value": 1}],
            {"register_count": 2, "max_steps": 10},
        )
    )
