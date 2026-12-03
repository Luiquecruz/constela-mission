Write a `ToSigned8(int value)` helper (`((value & 0xff) ^ 0x80) - 0x80`) and a `ComputeSubResult(int a, int b)` helper so `SUB` and `CMP` share the exact same `StatusFlags` logic without duplicating code.
---
Remember that `ADD` sets `Carry = (uA + uB > 255)` while `SUB` and `CMP` use the x86 unsigned-borrow convention `Carry = (uA < uB)`. `MOV` must not touch `Flags`.
---
For `JLT`, test `flags.Negative != flags.Overflow` rather than `flags.Negative` alone, and validate `Target` bounds (`target >= 0 && target < program.Count`) before deciding whether to jump.
