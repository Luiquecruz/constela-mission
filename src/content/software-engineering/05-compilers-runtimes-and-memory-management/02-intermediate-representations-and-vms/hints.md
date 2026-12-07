In `SUB` (and all non-commutative stack ops), pop `right = stack.pop()` FIRST and `left = stack.pop()` SECOND, then push `left - right`.

---

Increment `steps` before running each instruction and throw once `steps > maxSteps` (or if `pc` exits `instructions` without hitting `HALT`).

---

Track `stackOps` uniformly: every `pop` adds `1` and every `push` adds `1`, so `PUSH`/`LOAD`/`STORE`/`JZ` count `1` and `ADD`/`SUB`/`MUL` count `3`; update `maxStackDepth = max(maxStackDepth, stack.length)` after each push.

---

Validate register indices (`0 <= r < registerCount`), local slots (`0 <= slot < localCount`), and jump targets (`0 <= target < instructions.length`) inside helper functions so every op enforces identical bounds.
