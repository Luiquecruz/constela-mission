# Array of Structures vs. Structure of Arrays

Every record layout carries a hidden tax when tight inner loops inspect only a subset of its fields. An **Array of Structures** (**AoS**) packs hot and cold fields together inside each object stride, whereas a **Structure of Arrays** (**SoA**) stores each field in its own contiguous column—turning wasted DRAM transfers into dense L1d cache utilization and effortless SIMD execution.

You need: Contiguous Array vs. Linked List Cache Simulation and Primitive Contiguous Arrays in Hardware.

## Stride Dilution and Cache-Line Bandwidth Waste

Suppose a service processes `recordCount` events where every hot pass reads an 8-byte `amountCents` field alongside `56` bytes of unreferenced cold metadata (`accountLabel`, `auditTrace`, `notes`):

- **AoS Layout:** Sequential records sit `stride = hotFieldBytes + coldFieldsBytes = 64` bytes apart. Every step lands on a new 64-byte cache line (`lineTransfers = recordCount`), transferring `64` bytes from DRAM just to read `8` useful bytes (**`12.5%` cache utilization**).
- **SoA Layout:** All `hotFieldBytes` (`8` bytes) sit tightly side-by-side in one contiguous column (`stride = hotFieldBytes = 8`). Each fetched 64-byte line packs **`8` hot fields consecutively**, triggering only `1` line transfer per `8` records (`lineTransfers` drops 8× and **cache utilization reaches `100%`** on full lines).

Even on small partial batches (`2` records totaling `16` useful bytes inside a single `64`-byte line), `bytesTransferred` is ALWAYS `lineTransfers * lineSizeBytes` (`64`), yielding exact partial `cacheUtilization = usefulBytes / bytesTransferred = 0.25`.

## Turning Bandwidth Savings into Speedup

Under streaming AMAT (`totalLatencyNs = recordCount * l1HitNs + lineTransfers * ramLatencyNs`), eliminating cold-field cache transfers reduces `lineReductionRatio = aos.lineTransfers / soa.lineTransfers` and accelerates memory-bound scans via `latencySpeedupRatio = aos.totalLatencyNs / soa.totalLatencyNs`. Moreover, SoA aligns uniform primitive columns seamlessly for hardware vectorization.

## What breaks in production

Pricing batch scorers, telemetry rollup engines, and analytics collectors storing wide AoS domain records (`512+` bytes per object) suffer catastrophic memory-bandwidth starvation during aggregation sweeps. Adding more worker threads simply saturates socket DRAM channels fetching cold description strings nobody reads, whereas splitting hot numeric attributes into parallel SoA slices cuts batch P99 latency by 60%–85% on the same hardware.

## Common mistakes

- Calculating `bytesTransferred` as `recordCount * hotFieldBytes` instead of `lineTransfers * lineSizeBytes`, falsely reporting `100%` cache utilization even when partial cache lines or wide AoS strides waste most of every DRAM transfer.
- Allowing `hotFieldBytes` to exceed `lineSizeBytes` without accounting for split-line reads, or forgetting zero-record guards when dividing ratios.
- Applying SoA blindly to point-lookup workloads that always inspect every field of one random record by ID (where AoS keeps a record's fields on the same cache line instead of splitting across multiple arrays).

## In practice

Use AoS when workloads fetch full records randomly by key (point lookups), and switch to SoA (or hybrid hot/cold arrays) whenever streaming pipelines, query scans, or scoring engines touch only a few fields across thousands of records.

## Check yourself

1. With `hotFieldBytes = 8`, `coldFieldsBytes = 56`, and `64`-byte cache lines, what cache utilization does an AoS scan achieve vs. an SoA scan across `1,024` records?
2. Why does a partial batch touching only `16` bytes still incur `64` `bytesTransferred` in hardware?
3. When can AoS actually trigger *fewer* cache misses than SoA?
