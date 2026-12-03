def to_twos_complement(value: int, bits: int) -> str:
    # TODO: validate bits (2..32) and signed range, then encode negative values in two's complement
    return format(max(0, value), f"0{bits}b")


def from_twos_complement(bit_string: str) -> int:
    # TODO: validate bit_string (length 2..32, only '0' and '1') and subtract 2^bits when sign bit is '1'
    return int(bit_string, 2)


def wrapping_add_signed(a: int, b: int, bits: int) -> dict[str, int | bool]:
    # TODO: wrap (a + b) modulo 2^bits into signed [min, max] and detect same-sign overflow
    _ = bits
    return {"result": a + b, "overflow": False}


def audit_float_ledger(cents_list: list[int]) -> dict[str, int | bool]:
    # TODO: compute exact_cents and compare against sequential naive += cents / 100.0 sum
    exact_cents = sum(cents_list)
    return {"exact_cents": exact_cents, "has_drift": False}


if __name__ == "__main__":
    print(to_twos_complement(-5, 8))
    print(wrapping_add_signed(120, 20, 8))
    print(audit_float_ledger([100, 250, 500]))
