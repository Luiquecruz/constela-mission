Implement `execute_stack_vm(instructions: list[dict], config: dict) -> dict` and `execute_register_vm(instructions: list[dict], config: dict) -> dict` in Python:

- **Stack VM (`execute_stack_vm`)**:
  - `config`: `{"local_count": int (1..32), "max_steps": int (1..100_000)}` (reject `bool`).
  - Instructions: `"PUSH"` (`"value"`), `"LOAD"` (`"slot"`), `"STORE"` (`"slot"`), `"ADD"`, `"SUB"` (left minus right: second-popped minus top-popped), `"MUL"`, `"JZ"` (`"target"`), `"JMP"` (`"target"`), `"HALT"`.
  - Track `steps` (incremented before each instruction), `stack_ops` (1 per push or pop), `max_stack_depth`, and `locals`. Return top of stack (`0` if empty) on `"HALT"`.
  - Reject empty instructions, invalid opcodes, bad slots or jump targets, stack underflow, falling off end without `"HALT"`, or exceeding `max_steps`.
  - Returns `{"result", "steps", "stack_ops", "max_stack_depth", "locals"}`.

- **Register VM (`execute_register_vm`)**:
  - `config`: `{"register_count": int (1..32), "max_steps": int (1..100_000)}`.
  - Instructions: `"MOVI"` (`"dst"`, `"value"`), `"ADD"|"SUB"|"MUL"` (`"dst"`, `"src1"`, `"src2"`), `"JZ"` (`"reg"`, `"target"`), `"JMP"` (`"target"`), `"HALT"` (optional `"reg"`, default `0`).
  - Returns `{"result", "steps", "register_writes", "registers"}`.
