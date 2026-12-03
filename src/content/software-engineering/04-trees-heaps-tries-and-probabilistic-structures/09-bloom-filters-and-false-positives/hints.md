In `mightContain(key)`, return `false` immediately on the VERY FIRST probed bit that is `0`; only return `true` when ALL `hashCount` bits are set.

---

Use `const h2 = (fmix32(fnv1a32(key, 0x9e3779b9)) | 1) >>> 0` so `h2` is always positive and odd before evaluating `(h1 + i * h2) % bitCount`.

---

Maintain an exact `setBits` counter incremented only when `(bytes[byteIdx] & mask) === 0` during `add(key)` so repeated bit hits never inflate `fillRatio()`.
