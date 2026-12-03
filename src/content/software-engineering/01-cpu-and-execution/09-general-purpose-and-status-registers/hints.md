Write a `toSigned8(n)` helper (`((n & 0xff) ^ 0x80) - 0x80`) and a `computeSubFlags(a, b)` helper so `SUB` and `CMP` share the exact same flag logic without duplicating code.
---
Remember that `ADD` sets `carry = (uA + uB > 255)` while `SUB` and `CMP` use the x86 unsigned-borrow convention `carry = (uA < uB)`. `MOV` must not touch `flags`.
---
For `JLT`, test `flags.negative !== flags.overflow` rather than `flags.negative` alone, and validate `target` bounds (`Number.isInteger(target) && target >= 0 && target < program.length`) before deciding whether to jump.
