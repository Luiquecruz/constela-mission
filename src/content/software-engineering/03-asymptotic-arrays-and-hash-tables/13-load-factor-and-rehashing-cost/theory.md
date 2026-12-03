# Load Factor Thresholds and Rehashing Cost

A hash table relies on free headroom to maintain constant-time access. As **load factor** $\alpha = \text{size} / \text{capacity}$ climbs toward `1.0`, collisions compound nonlinearly—especially under open addressing—until the table must allocate a larger bucket array and **rehash** every live key into fresh slots.

You need: Open Addressing, Linear Probing, and Robin Hood Hashing and Dynamic Array Growth Factors and Reallocation.

## Why Linear Probing Explodes Near 100% Occupancy

Knuth's classic probe approximations expose the stark difference between chaining and linear probing as load $\alpha < 1$ rises:

- **Separate Chaining Expected Probes:** `1 + alpha / 2` (linear in load; even at $\alpha = 0.8$, chains average only `1.4` entries).
- **Linear Probing Successful Search:** `0.5 * (1 + 1 / (1 - alpha))` (`1.5` probes at $\alpha = 0.5$, rising to `3.0` at $\alpha = 0.8$).
- **Linear Probing Unsuccessful Search / Insert:** `0.5 * (1 + 1 / (1 - alpha)^2)`. Because empty gaps disappear and clusters coalesce, at $\alpha = 0.8$ misses scan **`13.0`** slots on average, and at $\alpha = 0.95$ misses scan **`200.5`** slots!

That nonlinear `(1 - alpha)^2` wall explains why production open-addressing tables cap `maxLoadFactor` strictly around `0.75` to `0.875` (for instance `7/8` in SwissTable or `2/3` in CPython compact dicts).

## Rehashing Cost and Idempotent Key Updates

Whenever inserting a **brand-new** key would push `(size + 1) / capacity > maxLoadFactor`, the table grows `capacity = max(capacity + 1, floor(capacity * growthFactor))` and re-inserts all `size` existing keys into the new bucket array (`rehashCount++`, `totalRehashedEntries += size`). Updating an **already-present** key must never increment `size` or trigger a rehash—overwriting in place keeps load unchanged.

## What breaks in production

Large in-memory feature stores and session indexes frequently freeze services for hundreds of milliseconds during traffic surges when an unreserved hash map crosses `524,288` or `1,048,576` keys and performs a blocking full-table rehash on the request thread—or worse, forgets to pre-reserve `initialCapacity = Math.ceil(expectedKeys / maxLoadFactor)`, causing half a dozen stop-the-world rehashes while warming up caches at startup.

## Common mistakes

- Treating repeated updates to duplicate keys as new insertions that increment `size` and push the table past `maxLoadFactor` into premature rehashing.
- Calculating preallocation capacity simply as `expectedKeys` instead of `ceil(expectedKeys / maxLoadFactor)`, guaranteeing an unwanted rehash at 75% progress.
- Running linear-probing hash tables at `0.95` load factor to "save RAM", unaware that missing-key lookups explode to hundreds of slot probes per call.

## In practice

Target `maxLoadFactor` around `0.65`–`0.85` for open addressing, size caches upfront using `expectedUniqueKeys / maxLoadFactor` to skip warmup rehashes completely, and track `maxSingleRehashEntries` in telemetry when profiling tail-latency spikes. Avoiding unscheduled full-table rehashes on hot request threads keeps P99 response times stable under sudden startup bursts.

## Check yourself

1. Using Knuth's approximation, why do missing-key probes under linear probing jump from `2.5` at $\alpha = 0.5$ to `13.0` at $\alpha = 0.8$?
2. How does overwriting an existing key affect load factor and rehashing decisions?
3. If you expect `750` unique keys with `maxLoadFactor = 0.75`, what minimum `initialCapacity` avoids all rehashes?
