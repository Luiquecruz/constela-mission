def _is_strict_int(value: object) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _signed_bounds(bits: int) -> tuple[int, int, int, int]:
    if not _is_strict_int(bits) or bits < 2 or bits > 32:
        raise ValueError(f"bits must be an integer between 2 and 32, got {bits}")
    half = 1 << (bits - 1)
    return -half, half - 1, half, half * 2


def _assert_signed_in_range(value: int, min_val: int, max_val: int, name: str) -> None:
    if not _is_strict_int(value) or value < min_val or value > max_val:
        raise ValueError(f"{name} ({value}) is outside [{min_val}, {max_val}]")


def to_twos_complement(value: int, bits: int) -> str:
    min_val, max_val, _, modulus = _signed_bounds(bits)
    _assert_signed_in_range(value, min_val, max_val, "value")
    unsigned = modulus + value if value < 0 else value
    return f"{unsigned:0{bits}b}"


def from_twos_complement(bit_string: str) -> int:
    if not isinstance(bit_string, str) or len(bit_string) < 2 or len(bit_string) > 32 or any(ch not in ("0", "1") for ch in bit_string):
        raise ValueError("bit_string must be 2 to 32 binary digits")
    _, _, _, modulus = _signed_bounds(len(bit_string))
    raw = int(bit_string, 2)
    return raw - modulus if bit_string[0] == "1" else raw


def wrapping_add_signed(a: int, b: int, bits: int) -> dict[str, int | bool]:
    min_val, max_val, half, modulus = _signed_bounds(bits)
    _assert_signed_in_range(a, min_val, max_val, "a")
    _assert_signed_in_range(b, min_val, max_val, "b")
    wrapped = (a + b) & (modulus - 1)
    result = wrapped - modulus if wrapped >= half else wrapped
    overflow = (a >= 0 and b >= 0 and result < 0) or (a < 0 and b < 0 and result >= 0)
    return {"result": result, "overflow": overflow}


def audit_float_ledger(cents_list: list[int]) -> dict[str, int | bool]:
    exact_cents = 0
    naive = 0.0
    for cents in cents_list:
        if not _is_strict_int(cents):
            raise ValueError(f"cents entry must be an integer, got {cents}")
        exact_cents += cents
        naive += cents / 100.0
    has_drift = abs(naive * 100.0 - exact_cents) > 1e-9
    return {"exact_cents": exact_cents, "has_drift": has_drift}


if __name__ == "__main__":
    print(to_twos_complement(-5, 8))
    print(wrapping_add_signed(120, 20, 8))
    print(audit_float_ledger([100, 250, 500]))
