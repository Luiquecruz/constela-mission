VALID_REGISTERS = {"R0", "R1", "R2", "R3"}


def _to_signed8(value):
    return ((value & 0xFF) ^ 0x80) - 0x80


def _require_register(name, role):
    if not isinstance(name, str) or name not in VALID_REGISTERS:
        raise ValueError(f"Invalid {role} register: {name!r}")
    return name


def _require_target(target, program_length):
    if isinstance(target, bool) or not isinstance(target, int) or target < 0 or target >= program_length:
        raise ValueError(f"Out-of-bounds jump target: {target!r}")
    return target


def _compute_sub_result(a, b):
    u_a = a & 0xFF
    u_b = b & 0xFF
    res = _to_signed8(u_a - u_b)
    return res, {
        "zero": res == 0,
        "negative": res < 0,
        "carry": u_a < u_b,
        "overflow": (a >= 0 and b < 0 and res < 0) or (a < 0 and b >= 0 and res >= 0),
    }


def run_register_machine(program, max_steps):
    registers = {"R0": 0, "R1": 0, "R2": 0, "R3": 0}
    flags = {"zero": False, "negative": False, "carry": False, "overflow": False}
    pc = 0
    steps = 0

    while pc < len(program):
        if steps >= max_steps:
            raise ValueError(f"Step budget exceeded ({max_steps})")
        inst = program[pc]
        opcode = inst.get("opcode")
        steps += 1

        if opcode == "MOV":
            dst = _require_register(inst.get("dst"), "dst")
            value = inst.get("value")
            if isinstance(value, bool) or not isinstance(value, int):
                raise ValueError(f"Invalid immediate value for MOV: {value!r}")
            registers[dst] = _to_signed8(value)
            pc += 1
        elif opcode == "ADD":
            dst = _require_register(inst.get("dst"), "dst")
            a = registers[_require_register(inst.get("src_a"), "src_a")]
            b = registers[_require_register(inst.get("src_b"), "src_b")]
            total = (a & 0xFF) + (b & 0xFF)
            res = _to_signed8(total)
            flags = {
                "zero": res == 0,
                "negative": res < 0,
                "carry": total > 255,
                "overflow": (a >= 0 and b >= 0 and res < 0) or (a < 0 and b < 0 and res >= 0),
            }
            registers[dst] = res
            pc += 1
        elif opcode == "SUB":
            dst = _require_register(inst.get("dst"), "dst")
            a = registers[_require_register(inst.get("src_a"), "src_a")]
            b = registers[_require_register(inst.get("src_b"), "src_b")]
            res, flags = _compute_sub_result(a, b)
            registers[dst] = res
            pc += 1
        elif opcode == "CMP":
            a = registers[_require_register(inst.get("src_a"), "src_a")]
            b = registers[_require_register(inst.get("src_b"), "src_b")]
            _, flags = _compute_sub_result(a, b)
            pc += 1
        elif opcode == "JEQ":
            target = _require_target(inst.get("target"), len(program))
            pc = target if flags["zero"] else pc + 1
        elif opcode == "JLT":
            target = _require_target(inst.get("target"), len(program))
            pc = target if flags["negative"] != flags["overflow"] else pc + 1
        elif opcode == "HALT":
            break
        else:
            raise ValueError(f"Unknown opcode: {opcode!r}")

    return {"registers": registers, "flags": flags, "steps": steps}


if __name__ == "__main__":
    print(
        run_register_machine(
            [
                {"opcode": "MOV", "dst": "R0", "value": 100},
                {"opcode": "MOV", "dst": "R1", "value": 50},
                {"opcode": "ADD", "dst": "R2", "src_a": "R0", "src_b": "R1"},
                {"opcode": "HALT"},
            ],
            10,
        )
    )
