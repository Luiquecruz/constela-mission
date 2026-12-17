## Two-Table Kernel Architecture

Separating `Dictionary<int, int> _fdToOfd` from `Dictionary<int, OfdEntry> _ofds` captures both POSIX guarantees cleanly:

1. **Lowest-free slot allocation:** Linear scan from `0` to `_softLimit - 1` finds the smallest unused FD in deterministic $O(\text{softLimit})$ time.
2. **OFD reference counting:** `Dup` binds the newly allocated FD to the same `ofdId` and increments `RefCount`; `Close` decrements `RefCount` and removes the OFD entry only at `0`, reporting `UnderlyingReleased = true`.
3. **Soft limit updates:** `SetSoftLimit` checks `[3, _hardLimit]` and leaves already-open descriptors intact until `Close` frees them.
