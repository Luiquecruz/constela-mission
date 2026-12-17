# Non-Cryptographic Hash Functions and Dispersion

Every hash-table lookup starts by turning an arbitrary-length key into an integer array index in just a few nanoseconds. Cryptographic hashes such as SHA-256 burn hundreds of CPU cycles per short string to resist preimage attacks, whereas in-memory hash tables rely on fast **non-cryptographic hashes** engineered purely for speed and uniform bit **dispersion**.

You need: Binary, Two's Complement and Floating Point and Big O Complexity in Production Servers.

## FNV-1a and Murmur-Style Avalanche Mixing

**FNV-1a** (Fowler-Noll-Vo) demonstrates clean non-cryptographic mixing over UTF-8 byte sequences in two arithmetic operations per byte:

1. Start from the 32-bit unsigned offset basis `0x811c9dc5`.
2. For each UTF-8 byte, XOR it into the low byte (`hash ^= byte`) and multiply by the FNV prime `0x01000193` modulo `2^32`.

Because FNV-1a feeds one byte at a time with one multiply per byte, short related keys like `"k1"` and `"k2"` can still exhibit weak high-bit or low-bit correlation when truncated straight modulo small power-of-two bucket counts. Applying a **finalizer** such as Murmur3 `fmix32` runs XOR-shifts (`>>> 16`, `>>> 13`, `>>> 16`) interleaved with odd 32-bit constants (`0x85ebca6b`, `0xc2b2ae35`) to enforce the **avalanche effect**: flipping a single input bit flips roughly half of all 32 output bits unpredictably.

## Unsigned 32-Bit Wrap-Around Across Runtimes

Hash multiplication intentionally overflows 32 bits continuously. Any language implementing bit-identical hashes across platforms must enforce **unsigned 32-bit wrap-around** (`>>> 0` and `Math.imul` in TypeScript, `& 0xFFFFFFFF` in arbitrary-precision Python ints, and `unchecked` `uint` in C#). Using standard 53-bit floats for multiplication loses precision once products cross `2^53`, while signed shifts (`>>`) propagate sign bits into negative bucket indices!

## What breaks in production

Distributed shard routers and cross-language feature-flag bucketers frequently break silently when one service uses UTF-16 code units instead of UTF-8 bytes, or computes signed 32-bit shifts (`hash % bucketCount`) that evaluate to negative bucket offsets for half of all user IDs. Requests crash with out-of-bounds panics or silently route identical tenant keys to completely different cache shards depending on which microservice computed the hash.

## Common mistakes

- Using signed 32-bit arithmetic or arithmetic right shift (`>>`), producing negative hash integers or negative modulo bucket indices in memory tables.
- Iterating over UTF-16 character codes instead of raw UTF-8 encoded bytes, diverging on non-ASCII strings across runtimes.
- Performing standard double-precision integer multiplication (`a * b`) instead of exact 32-bit wrapping multiplication (`imul` / `0xFFFFFFFF` masking), silently losing low bits past `2^53`.

## In practice

Always encode keys to UTF-8 bytes before hashing, mask or cast to unsigned 32-bit (`uint32`) at every multiply/shift stage, and follow lightweight byte loops with an avalanche finalizer when truncating to small power-of-two table sizes. Never reuse non-cryptographic hashes for password storage or authentication tokens.

## Check yourself

1. Why does XOR-before-multiply in FNV-1a achieve better low-bit dispersion than multiply-before-XOR on short keys?
2. What breaks in bucket indexing if a 32-bit hash uses signed right shift (`>>`) instead of logical zero-fill right shift (`>>>`)?
3. Why must distributed routing hashes serialize strings as UTF-8 bytes explicitly rather than hashing raw in-memory character units?
