1. Implement `fnv1a32` over `TextEncoder` UTF-8 bytes using `0x811c9dc5`, XOR-before-multiply, `Math.imul`, and `>>> 0`.
2. Implement `avalancheMix32` validating `[0, 0xFFFFFFFF]` and executing the three unsigned XOR-shift/multiply finalizer rounds.
3. Implement `measureBucketDistribution` validating dense string keys and `1..100_000` buckets, tallying bucket loads, empty slots, and total collisions.
