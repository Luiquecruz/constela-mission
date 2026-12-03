def execute_program(program, max_cycles):
    registers = {"R0": 0, "R1": 0, "R2": 0, "R3": 0}
    pc = 0
    cycles = 0
    trace = []

    while pc < len(program):
        if cycles >= max_cycles:
            raise ValueError(f"Cycle limit exceeded ({max_cycles})")
        instruction = program[pc]
        opcode = instruction["opcode"]
        trace.append({"pc": pc, "opcode": opcode})
        cycles += 1

        if opcode == "LOAD":
            # TODO: validate dst register and integer immediate value before writing
            registers[instruction["dst"]] = instruction["value"]
            pc += 1
        elif opcode == "ADD":
            # TODO: validate dst, src_a, and src_b register names
            registers[instruction["dst"]] = registers[instruction["src_a"]] + registers[instruction["src_b"]]
            pc += 1
        elif opcode == "SUB":
            # TODO: validate dst, src_a, and src_b register names
            registers[instruction["dst"]] = registers[instruction["src_a"]] - registers[instruction["src_b"]]
            pc += 1
        elif opcode == "JZ":
            # TODO: validate register & target bounds, and jump only when registers[src_a] == 0 (otherwise pc += 1)
            pc = instruction["target"]
        elif opcode == "HALT":
            break
        else:
            # TODO: raise ValueError for unknown opcodes
            pc += 1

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
