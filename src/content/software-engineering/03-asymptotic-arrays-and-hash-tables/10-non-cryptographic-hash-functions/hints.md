Use `Math.imul(a, b) >>> 0` and unsigned right shift `>>>` at every step so JavaScript never interprets bit 31 as a negative signed 32-bit integer or loses low bits in float multiplication.

---

Encode strings via `new TextEncoder().encode(text)` so multi-byte UTF-8 sequences like `"café"` hash identically across runtimes.

---

Compute `collisionCount` across buckets by summing `count - 1` for every bucket with `count > 1`.
