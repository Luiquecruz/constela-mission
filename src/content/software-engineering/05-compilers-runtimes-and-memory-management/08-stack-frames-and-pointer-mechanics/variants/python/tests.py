@test("grows stack downward with aligned frame pointers and restores previous state on pop")
def _():
    stack = mod.CallStackMachine(4096, 256, 16)
    f1 = stack.push_frame("main", 8, 1000)
    assert f1 == {
        "function_name": "main",
        "locals_bytes": 8,
        "return_address": 1000,
        "frame_size_bytes": 32,
        "saved_fp": 4096,
        "frame_pointer": 4080,
        "stack_pointer": 4064,
    }

    f2 = stack.push_frame("helper", 0, 1044)
    assert f2["saved_fp"] == 4080
    assert f2["frame_pointer"] == 4048
    assert f2["stack_pointer"] == 4048
    assert f2["frame_size_bytes"] == 16

    assert stack.pop_frame() == f2
    assert stack.snapshot()["stack_pointer"] == 4064
    assert stack.snapshot()["frame_pointer"] == 4080

    assert stack.pop_frame() == f1
    assert stack.snapshot()["stack_pointer"] == 4096
    assert stack.snapshot()["frame_pointer"] == 4096
    assert stack.snapshot()["depth"] == 0


# beginner mistake: forgetting to align frame size up to the stack alignment boundary
@test("rounds each frame up to stack alignment and tracks peak stack bytes")
def _():
    stack = mod.CallStackMachine(8192, 512, 16)
    stack.push_frame("small", 5, 200)
    stack.push_frame("tiny", 1, 240)

    mid = stack.snapshot()
    assert mid["used_bytes"] == 64
    assert mid["peak_used_bytes"] == 64
    assert mid["peak_depth"] == 2

    stack.pop_frame()
    after_pop = stack.snapshot()
    assert after_pop["used_bytes"] == 32
    assert after_pop["peak_used_bytes"] == 64
    assert after_pop["peak_depth"] == 2


@test("leaves stack state intact when a push exceeds the stack byte limit")
async def _():
    stack = mod.CallStackMachine(1024, 64, 16)
    stack.push_frame("outer", 16, 100)
    before = stack.snapshot()

    await capture_error(lambda: stack.push_frame("tooDeep", 32, 140))
    assert stack.snapshot() == before


@test("rejects invalid stack configurations, underflow pops, and invalid frame arguments")
async def _():
    await capture_error(lambda: mod.CallStackMachine(1000, 64, 12))
    await capture_error(lambda: mod.CallStackMachine(32, 64, 16))

    stack = mod.CallStackMachine(1024, 64, 16)
    await capture_error(lambda: stack.pop_frame())
    await capture_error(lambda: stack.push_frame("   ", 0, 10))
    await capture_error(lambda: stack.push_frame("fn", -1, 10))
