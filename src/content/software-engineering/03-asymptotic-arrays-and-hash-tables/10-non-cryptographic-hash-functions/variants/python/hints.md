Because Python integers have arbitrary precision, mask with `& 0xFFFFFFFF` after every XOR/multiply step so results stay strictly in unsigned 32-bit range.

---

Encode strings via `text.encode("utf-8")` so multi-byte characters match UTF-8 FNV-1a byte-for-byte across platforms.

---

Guard `value` and `bucket_count` against `bool` with `isinstance(v, bool)`.
