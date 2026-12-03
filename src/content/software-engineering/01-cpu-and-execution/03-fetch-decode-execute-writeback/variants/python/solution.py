VALID_REGISTERS = {"R0", "R1", "R2", "R3"}


def _require_register(name, role):
    if not isinstance(name, str) or name not in VALID_REGISTERS:
        raise ValueError(f"Invalid {role} register: {name!r}")
    return name


def _require_target(target, program_length):
    if isinstance(target, bool) or not isinstance(target, int) or target < 0 or target >= program_length:
        raise ValueError(f"Out-of-bounds jump target: {target!r}")
    return target


def execute_program(program, max_cycles):
    registers = {"R0": 0, "R1": 0, "R2": 0, "R3": 0}
    pc = 0
    cycles = 0
    trace = []

    while pc < len(program):
        if cycles >= max_cycles:
            raise ValueError(f"Cycle limit exceeded ({max_cycles})")
        instruction = program[pc]
        opcode = instruction.get("opcode")
        trace.append({"pc": pc, "opcode": opcode})
        cycles += 1

        if opcode == "LOAD":
            dst = _require_register(instruction.get("dst"), "dst")
            value = instruction.get("value")
            if isinstance(value, bool) or not isinstance(value, int):
                raise ValueError(f"Invalid immediate value for LOAD: {value!r}")
            registers[dst] = value
            pc += 1
        elif opcode == "ADD":
            dst = _require_register(instruction.get("dst"), "dst")
            src_a = _require_register(instruction.get("src_a"), "src_a")
            src_b = _require_register(instruction.get("src_b"), "src_b")
            registers[dst] = registers[src_a] + registers[src_b]
            pc += 1
        elif opcode == "SUB":
            dst = _require_register(instruction.get("dst"), "dst")
            src_a = _require_register(instruction.get("src_a"), "src_a")
            src_b = _require_register(instruction.get("src_b"), "src_b")
            registers[dst] = registers[src_a] - registers[src_b]
            pc += 1
        elif opcode == "JZ":
            src_a = _require_register(instruction.get("src_a"), "src_a")
            target = _require_target(instruction.get("target"), len(program))
            pc = target if registers[src_a] == 0 else pc + 1
        elif opcode == "HALT":
            break
        else:
            raise ValueError(f"Unknown opcode: {opcode!r}")

    return {"registers": registers, "cycles": cycles, "trace": trace}


if __name__ == "__main__":
    print(
        execute_program(
            [
                {"opcode": "LOAD", "dst": "R0", "value": 10},
                {"opcode": "LOAD", "dst": "R1", "value": 4},
                {"opcode": "SUB", "dst": "R2", "src_a": "R0", "src_b": "R1"},
                {"opcode": "HALT"},
            ],
            20,
        )
    )
