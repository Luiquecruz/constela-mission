Build a deterministic CPU simulator that runs a list of instructions through the fetch-decode-execute-writeback cycle.

```python
def execute_program(program: list[dict], max_cycles: int) -> dict: ...
# returns {"registers": {"R0": int, "R1": int, "R2": int, "R3": int}, "cycles": int, "trace": [{"pc": int, "opcode": str}, ...]}
```

Initial state: registers `R0`, `R1`, `R2`, and `R3` all start at `0`, and `pc` starts at `0`.

Each cycle fetches `program[pc]`, appends `{"pc": pc, "opcode": opcode}` to `trace`, increments `cycles` by `1`, and executes the instruction:

| Opcode | Keys | Behavior |
| --- | --- | --- |
| `LOAD` | `dst`, `value` | Stores `value` in `dst` and advances `pc` to `pc + 1` |
| `ADD` | `dst`, `src_a`, `src_b` | Stores `registers[src_a] + registers[src_b]` in `dst` and advances `pc` to `pc + 1` |
| `SUB` | `dst`, `src_a`, `src_b` | Stores `registers[src_a] - registers[src_b]` in `dst` and advances `pc` to `pc + 1` |
| `JZ` | `src_a`, `target` | Sets `pc = target` when `registers[src_a] == 0`; otherwise sets `pc = pc + 1` |
| `HALT` | — | Stops execution immediately (still counted in `cycles` and `trace`) |

Execution also stops cleanly if `pc` reaches `len(program)`.

Raise a `ValueError` if:
- `cycles >= max_cycles` before the program halts or reaches `len(program)`,
- an instruction has an unknown `opcode`,
- any referenced register (`dst`, `src_a`, or `src_b`) is not one of `"R0"`, `"R1"`, `"R2"`, `"R3"`, or
- a `JZ` instruction has an out-of-bounds `target` (`< 0` or `>= len(program)`, or not an `int`).
