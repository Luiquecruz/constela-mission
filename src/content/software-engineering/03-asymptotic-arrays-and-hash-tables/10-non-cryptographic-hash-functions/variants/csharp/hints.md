Use `uint` (not signed `int`) wrapped inside `unchecked { ... }` so bitwise shifts are logical zero-fill shifts and 32-bit overflow wraps modulo 2^32.

---

Encode strings via `Encoding.UTF8.GetBytes(text)` (with `using System.Text;`) so UTF-8 code points hash identically across languages.

---

Validate `keys` non-null, every entry non-null, and `bucketCount` in `1..100_000` before allocating the bucket counts array.
