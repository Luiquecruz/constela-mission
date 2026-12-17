from __future__ import annotations


def _bounded_int(value: object, low: int, high: int, label: str) -> int:
    if not isinstance(value, int) or isinstance(value, bool) or value < low or value > high:
        raise ValueError(f"{label} must be an integer between {low} and {high}")
    return value


def _exact_int(value: object, label: str) -> int:
    if not isinstance(value, int) or isinstance(value, bool):
        raise ValueError(f"{label} must be an integer")
    return value


def execute_stack_vm(instructions: list[dict], config: dict) -> dict:
    if not isinstance(instructions, list) or len(instructions) == 0:
        raise ValueError("instructions must be a non-empty list")
    if not isinstance(config, dict):
        raise ValueError("config must be a dict")

    local_count = _bounded_int(config.get("local_count"), 1, 32, "local_count")
    max_steps = _bounded_int(config.get("max_steps"), 1, 100_000, "max_steps")

    locals_mem = [0] * local_count
    stack: list[int] = []
    pc = 0
    steps = 0
    stack_ops = 0
    max_stack_depth = 0

    def push_val(v: int) -> None:
        nonlocal stack_ops, max_stack_depth
        stack.append(v)
        stack_ops += 1
        if len(stack) > max_stack_depth:
            max_stack_depth = len(stack)

    def pop_val() -> int:
        nonlocal stack_ops
        if len(stack) == 0:
            raise ValueError("stack underflow")
        stack_ops += 1
        return stack.pop()

    while pc < len(instructions):
        steps += 1
        if steps > max_steps:
            raise ValueError("stack VM exceeded max_steps limit")

        instr = instructions[pc]
        if not isinstance(instr, dict):
            raise ValueError("instruction must be a dict")
        op = instr.get("op")

        if op == "PUSH":
            push_val(_exact_int(instr.get("value"), "value"))
            pc += 1
        elif op == "LOAD":
            slot = _bounded_int(instr.get("slot"), 0, local_count - 1, "slot")
            push_val(locals_mem[slot])
            pc += 1
        elif op == "STORE":
            slot = _bounded_int(instr.get("slot"), 0, local_count - 1, "slot")
            locals_mem[slot] = pop_val()
            pc += 1
        elif op in ("ADD", "SUB", "MUL"):
            right = pop_val()
            left = pop_val()
            if op == "ADD":
                push_val(left + right)
            elif op == "SUB":
                push_val(left - right)
            else:
                push_val(left * right)
            pc += 1
        elif op == "JZ":
            target = _bounded_int(instr.get("target"), 0, len(instructions) - 1, "target")
            cond = pop_val()
            pc = target if cond == 0 else pc + 1
        elif op == "JMP":
            pc = _bounded_int(instr.get("target"), 0, len(instructions) - 1, "target")
        elif op == "HALT":
            return {
                "result": stack[-1] if stack else 0,
                "steps": steps,
                "stack_ops": stack_ops,
                "max_stack_depth": max_stack_depth,
                "locals": locals_mem,
            }
        else:
            raise ValueError(f"unknown stack VM opcode: {op!r}")

    raise ValueError("stack VM terminated without HALT instruction")


def execute_register_vm(instructions: list[dict], config: dict) -> dict:
    if not isinstance(instructions, list) or len(instructions) == 0:
        raise ValueError("instructions must be a non-empty list")
    if not isinstance(config, dict):
        raise ValueError("config must be a dict")

    register_count = _bounded_int(config.get("register_count"), 1, 32, "register_count")
    max_steps = _bounded_int(config.get("max_steps"), 1, 100_000, "max_steps")

    registers = [0] * register_count
    pc = 0
    steps = 0
    register_writes = 0

    def check_reg(idx: object) -> int:
        return _bounded_int(idx, 0, register_count - 1, "reg")

    while pc < len(instructions):
        steps += 1
        if steps > max_steps:
            raise ValueError("register VM exceeded max_steps limit")

        instr = instructions[pc]
        if not isinstance(instr, dict):
            raise ValueError("instruction must be a dict")
        op = instr.get("op")

        if op == "MOVI":
            dst = check_reg(instr.get("dst"))
            registers[dst] = _exact_int(instr.get("value"), "value")
            register_writes += 1
            pc += 1
        elif op in ("ADD", "SUB", "MUL"):
            dst = check_reg(instr.get("dst"))
            a = registers[check_reg(instr.get("src1"))]
            b = registers[check_reg(instr.get("src2"))]
            if op == "ADD":
                registers[dst] = a + b
            elif op == "SUB":
                registers[dst] = a - b
            else:
                registers[dst] = a * b
            register_writes += 1
            pc += 1
        elif op == "JZ":
            reg = check_reg(instr.get("reg"))
            target = _bounded_int(instr.get("target"), 0, len(instructions) - 1, "target")
            pc = target if registers[reg] == 0 else pc + 1
        elif op == "JMP":
            pc = _bounded_int(instr.get("target"), 0, len(instructions) - 1, "target")
        elif op == "HALT":
            out_reg = 0 if instr.get("reg") is None else check_reg(instr.get("reg"))
            return {
                "result": registers[out_reg],
                "steps": steps,
                "register_writes": register_writes,
                "registers": registers,
            }
        else:
            raise ValueError(f"unknown register VM opcode: {op!r}")

    raise ValueError("register VM terminated without HALT instruction")
