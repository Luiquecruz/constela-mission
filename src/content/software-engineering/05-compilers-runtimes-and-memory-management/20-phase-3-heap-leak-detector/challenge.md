Implement `analyzeMemoryTraffic(snapshots: TrafficSnapshot[], config: LeakDetectorConfig): LeakDetectionReport` in TypeScript combining reachability pruning, dominator retained-size tracking, and growth-slope classification:

- **Validation**:
  - `snapshots`: non-empty array with `length >= 2` and strictly increasing non-negative integer `tick` values. Each snapshot validates unique non-empty trimmed node `id`, non-empty trimmed `tag`, integer `sizeBytes >= 0`, valid `roots`, and non-dangling `refs`.
  - `config`: integer `minGrowthTicks >= 1`, integer `minNetGrowthBytes >= 1`, finite number `minRetainedSlopeBytesPerTick > 0`.
- **Per-Snapshot Analysis**:
  - Extract reachable nodes starting from `roots` (ignore unreachable garbage completely!). Compute dominator `retainedBytes` per reachable node and sum reachable shallow bytes per `tag`.
- **Output (`LeakDetectionReport`)**:
  - `leakDetected`: `suspectTags.length > 0`.
  - `netHeapGrowthBytes`: `finalReachableBytes - initialReachableBytes`.
  - `heapSlopeBytesPerTick`: `netHeapGrowthBytes / (lastTick - firstTick)`.
  - `consecutiveGrowthTicks`: max consecutive strictly increasing reachable-byte transitions across adjacent snapshots.
  - `suspectTags`: all tags meeting `netGrowthBytes >= minNetGrowthBytes && growthTicks >= minGrowthTicks && slopeBytesPerTick >= minRetainedSlopeBytesPerTick`, sorted by `slopeBytesPerTick` desc, then `tag` ordinal asc. Each entry: `{ tag, initialBytes, finalBytes, netGrowthBytes, growthTicks, slopeBytesPerTick }`.
  - `topRetainers`: final-snapshot reachable nodes with `retainedGrowthBytes = finalRetainedBytes - initialRetainedBytes > 0` (`initialRetainedBytes = 0` if absent in snapshot 0), sorted by `retainedGrowthBytes` desc, then `id` ordinal asc. Each entry: `{ id, tag, finalShallowBytes, finalRetainedBytes, retainedGrowthBytes }`.
