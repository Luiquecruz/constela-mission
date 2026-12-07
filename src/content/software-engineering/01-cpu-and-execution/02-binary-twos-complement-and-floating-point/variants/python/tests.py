@test("encodes negative and positive values in two's complement")
def _():
    assert mod.to_twos_complement(5, 4) == "0101"
    assert mod.to_twos_complement(-1, 8) == "11111111"
    assert mod.to_twos_complement(-128, 8) == "10000000"
    assert mod.to_twos_complement(-2147483648, 32) == "10000000000000000000000000000000"


@test("decodes signed bit strings including the minimum value")
def _():
    assert mod.from_twos_complement("01111111") == 127
    assert mod.from_twos_complement("11111111") == -1
    assert mod.from_twos_complement("10000000") == -128
    assert mod.from_twos_complement("10000000000000000000000000000000") == -2147483648


@test("rejects values outside the signed bit width")
async def _():
    await capture_error(lambda: mod.to_twos_complement(128, 8))
    await capture_error(lambda: mod.to_twos_complement(-129, 8))
    await capture_error(lambda: mod.to_twos_complement(0, 1))
    await capture_error(lambda: mod.to_twos_complement(0, 33))
    await capture_error(lambda: mod.from_twos_complement("1"))
    await capture_error(lambda: mod.from_twos_complement("0102"))
    await capture_error(lambda: mod.wrapping_add_signed(128, 0, 8))


# beginner mistake: assuming signed integers widen instead of wrapping modulo 2^bits
@test("flags signed overflow when two positive integers wrap negative")
def _():
    assert mod.wrapping_add_signed(120, 20, 8) == {"result": -116, "overflow": True}
    assert mod.wrapping_add_signed(-128, -1, 8) == {"result": 127, "overflow": True}
    assert mod.wrapping_add_signed(100, -50, 8) == {"result": 50, "overflow": False}
    assert mod.wrapping_add_signed(2147483647, 1, 32) == {"result": -2147483648, "overflow": True}


@test("detects floating-point drift on decimal ledger sums")
async def _():
    assert mod.audit_float_ledger([100, 250, 500]) == {"exact_cents": 850, "has_drift": False}
    noisy_ledger = [19] * 10_000
    assert mod.audit_float_ledger(noisy_ledger) == {"exact_cents": 190_000, "has_drift": True}
    await capture_error(lambda: mod.audit_float_ledger([1.5]))
