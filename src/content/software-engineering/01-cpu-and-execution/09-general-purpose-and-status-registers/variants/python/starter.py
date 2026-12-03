def _to_signed8(value):
    return ((value & 0xFF) ^ 0x80) - 0x80


def run_register_machine(program, max_steps):
    registers = {"R0": 0, "R1": 0, "R2": 0, "R3": 0}
    flags = {"zero": False, "negative": False, "carry": False, "overflow": False}
    pc = 0
    steps = 0

    while pc < len(program):
        if steps >= max_steps:
            raise ValueError(f"Step budget exceeded ({max_steps})")
        inst = program[pc]
        opcode = inst["opcode"]
        steps += 1

        if opcode == "MOV":
            # TODO: validate dst register and integer value
            registers[inst["dst"]] = _to_signed8(inst["value"])
            pc += 1
        elif opcode == "ADD":
            # TODO: validate registers and set carry and overflow flags accurately
            res = _to_signed8(registers[inst["src_a"]] + registers[inst["src_b"]])
            flags["zero"] = res == 0
            flags["negative"] = res < 0
            registers[inst["dst"]] = res
            pc += 1
        elif opcode == "SUB":
            # TODO: validate registers and set carry (u_a < u_b) and overflow flags accurately
            res = _to_signed8(registers[inst["src_a"]] - registers[inst["src_b"]])
            flags["zero"] = res == 0
            flags["negative"] = res < 0
            registers[inst["dst"]] = res
            pc += 1
        elif opcode == "CMP":
            # TODO: compute SUB flags without modifying registers
            pc += 1
        elif opcode == "JEQ":
            # TODO: validate target bounds unconditionally
            pc = inst["target"] if flags["zero"] else pc + 1
        elif opcode == "JLT":
            # TODO: validate target bounds and branch on flags["negative"] != flags["overflow"]
            pc = inst["target"] if flags["negative"] else pc + 1
        elif opcode == "HALT":
            break
        else:
            # TODO: raise ValueError on unknown opcodes
            pc += 1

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
