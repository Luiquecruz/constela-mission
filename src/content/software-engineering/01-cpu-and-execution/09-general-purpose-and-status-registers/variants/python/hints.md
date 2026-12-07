Write a `_to_signed8(value)` helper (`((value & 0xFF) ^ 0x80) - 0x80`) and a `_compute_sub_result(a, b)` helper so `SUB` and `CMP` share the exact same flag logic without duplicating code.
---
Remember that `ADD` sets `carry = (u_a + u_b > 255)` while `SUB` and `CMP` use the x86 unsigned-borrow convention `carry = (u_a < u_b)`. `MOV` must not touch `flags`.
---
For `JLT`, test `flags["negative"] != flags["overflow"]` rather than `flags["negative"]` alone, and validate `target` bounds (`not isinstance(target, bool) and isinstance(target, int) and 0 <= target < len(program)`) before deciding whether to jump.
