# Bloom Filters and False Positive Mathematics

Storage engines and CDNs frequently reject millions of lookups for keys that **do not exist** (one-hit URLs or absent database rows). Keeping every key in an exact hash set burns gigabytes of RAM, whereas a **Bloom filter** answers membership in a compact bit array using mere bits per key—guaranteeing **zero false negatives** at the cost of a tunable false-positive rate.

You need: Non-Cryptographic Hash Functions and Dispersion and Hash DoS and Algorithmic Complexity Attacks.

## Bit-Packed Bitsets and Double Hashing

A standard Bloom filter allocates `bitCount` (`m`) bits initialized to zero inside `ceil(m / 8)` packed bytes (`byteIndex = floor(bit / 8)`, `bitMask = 1 << (bit % 8)`). Instead of running `k` completely separate cryptographic passes, **Kirsch-Mitzenmacher double hashing** computes just two independent unsigned 32-bit hashes `(h1, h2)` (`h2` forced odd with `| 1` so probes stay coprime to power-of-two sizes) and generates all `k` probes via:

`bitIndex(i) = (h1 + i * h2) % bitCount` for `i = 0 .. k - 1`

- **`add(key)`:** Sets all `k` bit positions to `1` (tracking unique newly flipped bits to maintain an exact `setBits` counter).
- **`mightContain(key)`:** Returns `true` ONLY when **every single one** of the `k` probed bits is `1`. If even one probed bit is `0`, `key` was **definitely never inserted**; if all `k` are `1`, `key` is *probably* present unless overlapping writes by other keys collided on all `k` positions.

## Optimal Sizing and Saturation Mathematics

Given expected capacity `n` (`expectedItems`) and acceptable false-positive error rate `p` (`0 < p < 1`), closed-form information theory minimizes space:

- `bitCount = max(8, ceil(-(n * ln(p)) / (ln(2)^2)))` (~9.59 bits per key for 1% false positives, vs. dozens of bytes per string key in a hash set!)
- `hashCount = clamp(1, 16, round((bitCount / n) * ln(2)))`

As keys accumulate, estimated false-positive probability scales with fill density: `(1 - exp(-k * insertedCount / m))^k`.

## What breaks in production

LSM-tree storage engines and web caches suffer devastating read amplification or silent data misses when misconfigured Bloom filters omit bit-packing (blowing RAM 8× with boolean arrays), compute signed negative `%` offsets from 32-bit hashes, or return `true` after only a partial subset of hash probes matches—or worst, skip resetting or sizing filters cleanly as active key count surpasses `n`, saturating `fillRatio` near `1.0` where nearly every missing key becomes a false positive and sends unthrottled misses straight to disk.

## Common mistakes

- Returning `true` in `mightContain` when any single probed hash bit matches instead of verifying that **all** `k` bit positions are `1`, inflating false positives catastrophically.
- Forgetting to force the second double-hash stride `h2` odd (or allowing `h2 = 0`), causing multiple probes `h1 + i * h2` to collapse onto the exact same bit slot when `h2` divides `bitCount`.
- Counting `add(key)` calls instead of tracking actually set bit indices, miscalculating `fillRatio` above `1.0` or missing overlapping bit flips.

## In practice

Compute `bitCount` and `hashCount` upfront from your expected distinct item ceiling and acceptable false-positive SLA (1% requires under 10 bits per key; 0.1% under 15 bits per key), monitor `fillRatio` in production metrics against `0.5`, and treat Bloom filters strictly as an optimization in front of authoritative storage—never as the sole source of truth because standard Bloom filters cannot delete safely.

## Check yourself

1. Why does a single `0` bit among `k` probe indices prove 100% certainty that a key was never added?
2. How many bytes of bitset RAM does storing 1,000,000 keys at a 1% target false-positive rate consume under optimal sizing?
3. What happens to Bloom filter precision if you keep adding 5× more keys than `expectedItems` without growing or rotating the filter?
