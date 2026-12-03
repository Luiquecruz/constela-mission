In `MightContain`, return `false` as soon as ANY probed bit is `0`, returning `true` only after verifying all `HashCount` bits are set.

---

Promote `h1` and `h2` to `ulong` before multiplying `(ulong)i * h2` so `h1 + i * h2` cannot overflow 32-bit `uint`.

---

Use `using System.Text;` for `Encoding.UTF8.GetBytes` and wrap `uint` FNV-1a / `fmix32` arithmetic in `unchecked { ... }`.
