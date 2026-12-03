Implement an 8-bit signed register machine simulator that maintains general-purpose registers (`R0`–`R3`) and ALU status flags (`zero`, `negative`, `carry`, `overflow`).

```python
def run_register_machine(program: list[dict], max_steps: int) -> dict: ...
# returns {"registers": {"R0": int, "R1": int, "R2": int, "R3": int},
#          "flags": {"zero": bool, "negative": bool, "carry": bool, "overflow": bool},
#          "steps": int}
```

Initial state: `R0`, `R1`, `R2`, and `R3` all start at `0` (range `-128..127`), all four flags start `False`, `pc` starts at `0`, and `steps` starts at `0`.

Signed 8-bit wrap helper: `to_signed8(n) = ((n & 0xFF) ^ 0x80) - 0x80`.

Each step fetches `program[pc]`, increments `steps` by `1`, and executes:

| Opcode | Keys | Behavior |
| --- | --- | --- |
| `MOV` | `dst`, `value` | Sets `registers[dst] = to_signed8(value)`, leaves `flags` unchanged, `pc += 1` |
| `ADD` | `dst`, `src_a`, `src_b` | `u_a = a & 0xFF`, `u_b = b & 0xFF`, `total = u_a + u_b`, `res = to_signed8(total)`. Updates `zero = (res == 0)`, `negative = (res < 0)`, `carry = (total > 255)`, `overflow = ((a >= 0 and b >= 0 and res < 0) or (a < 0 and b < 0 and res >= 0))`. Writes `res` to `dst`, `pc += 1` |
| `SUB` | `dst`, `src_a`, `src_b` | `u_a = a & 0xFF`, `u_b = b & 0xFF`, `res = to_signed8(u_a - u_b)`. Updates `zero = (res == 0)`, `negative = (res < 0)`, `carry = (u_a < u_b)` (x86 unsigned borrow), `overflow = ((a >= 0 and b < 0 and res < 0) or (a < 0 and b >= 0 and res >= 0))`. Writes `res` to `dst`, `pc += 1` |
| `CMP` | `src_a`, `src_b` | Updates the exact same flags as `SUB` without modifying any register, `pc += 1` |
| `JEQ` | `target` | Sets `pc = target` iff `flags["zero"]` is `True`, else `pc += 1` |
| `JLT` | `target` | Signed less-than: sets `pc = target` iff `flags["negative"] != flags["overflow"]`, else `pc += 1` |
| `HALT` | — | Stops execution immediately (counted in `steps`) |

Execution also stops cleanly if `pc == len(program)`.

Simulator validation rules — raise `ValueError` if:
- `steps >= max_steps` before halting or reaching `len(program)`,
- an instruction has an unknown `opcode`,
- any referenced register (`dst`, `src_a`, or `src_b`) is not one of `"R0"`, `"R1"`, `"R2"`, `"R3"`, or
- `JEQ` or `JLT` has an out-of-bounds `target` (`< 0` or `>= len(program)`, or not an `int`) — validated unconditionally whenever `JEQ` or `JLT` executes.
