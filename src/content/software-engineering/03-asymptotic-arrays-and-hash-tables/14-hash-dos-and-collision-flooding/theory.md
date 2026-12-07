# Hash DoS and Algorithmic Complexity Attacks

A well-behaved hash table averages $O(1)$ per lookup because keys spread uniformly across buckets. When an attacker controls request field names, query parameters, or JSON keys and can predict a deterministic unseeded hash function, every key can be crafted to land in the exact same bucket—turning linear $O(N)$ payload parsing into an $O(N^2)$ **Hash DoS** CPU freeze.

You need: Load Factor Thresholds and Rehashing Cost and Non-Cryptographic Hash Functions and Dispersion.

## Collision Flooding Mechanics

Consider a chained hash table using a predictable weak additive hash (`sum(utf8Bytes) % bucketCount`). Any permutation of the characters `"abc"` (`"abc"`, `"acb"`, `"bac"`, `"bca"`, `"cab"`, `"cba"`) sums to the exact same value (`294`) regardless of `bucketCount`. Submitting `N` colliding keys into one single bucket transforms inserting the `k`-th key into a linear scan over `k - 1` prior entries:

`0 + 1 + 2 + ... + (N - 1) = N * (N - 1) / 2 = Theta(N^2)`

With just `50,000` crafted keys in one HTTP form payload, the parser executes over `1,250,000,000` string comparisons on a single worker core, pinning the server process at 100% CPU for seconds on a tiny network packet.

## Defense: Per-Process Keyed Hashing (`seed`)

Production runtimes (such as CPython's randomized string hashing, V8's random heap seed, and Rust/C# randomized comparers) defeat precomputed collision floods by seeding the hash function with a secret per-process random integer (`seed`) generated at startup (`0 <= seed <= 0xFFFFFFFF`). Combining `seed` into the initial state (`0x811c9dc5 ^ seed`) followed by UTF-8 mixing and Murmur3 `fmix32` avalanche ensures attackers cannot predict bucket assignments offline. Care must be taken never to write truthy falsiness checks (`if (seed)`) that treat valid numeric seed `0` as unseeded!

## What breaks in production

Unprotected API gateways, custom query-string parsers, and multi-tenant JSON/XML ingest endpoints backed by unseeded or weak fixed-seed hash maps collapse completely when targeted by Hash DoS payloads. A single small HTTP POST request saturates an entire microservice instance's event loop or thread pool, causing cascading health-check failures and denying service to every legitimate caller simultaneously.

## Common mistakes

- Checking `if (seed)` instead of `seed !== null` (`seed is not None`), silently falling back to the vulnerable unseeded hash whenever the explicit random seed happens to be `0`.
- Relying solely on load-factor resizing to fix bucket collisions when colliding keys still map to the exact same bucket index regardless of expanded capacity.
- Exposing internal dictionary order or timing differences that leak the process hash seed back to external clients.

## In practice

Use language runtime dictionaries backed by randomized keyed hashes (such as SipHash or seeded SwissTables) for untrusted network input, always distinguish explicit `0` seeds from `null`/`None` disabled seeding, and enforce both maximum parsed field counts and per-bucket probe limits at API boundaries.

## Check yourself

1. Why does doubling hash-table capacity fail to prevent a Hash DoS flood built from additive UTF-8 anagrams like `"abc"` and `"cba"`?
2. How many total comparisons occur when inserting `1,000` distinct colliding keys sequentially into one bucket?
3. Why is checking `if (seed)` dangerous in hash-seed APIs when `seed` is an unsigned 32-bit integer?
