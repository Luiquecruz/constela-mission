Implement `SyscallProfiler.SimulateSyscallWorkload(SyscallConfig config, IReadOnlyList<SyscallRequest> requests)` in C#:

- **Records**:
  - `SyscallConfig(double ModeSwitchNs, double ContextSwitchNs, double CacheRefillPenaltyNs, double PerByteCopyNs, int BatchBufferBytes, int MaxPendingOps)`
  - `SyscallRequest(int Bytes, bool ForcesContextSwitch)`
  - `SyscallModeStats(int Syscalls, int ContextSwitches, double TotalLatencyNs)`
  - `SyscallComparison(long TotalBytes, SyscallModeStats Unbuffered, SyscallModeStats Batched, double SyscallReductionRatio, double LatencySpeedupRatio)`
- **Validation & Rules**: Finite `ModeSwitchNs > 0`, `ContextSwitchNs > 0`, `CacheRefillPenaltyNs >= 0`, `PerByteCopyNs >= 0`; `1 <= BatchBufferBytes <= 10_000_000`; `1 <= MaxPendingOps <= 100_000`; each request `1 <= Bytes <= 10_000_000`. Coalesce non-blocking writes in user space within `BatchBufferBytes` and `MaxPendingOps`, flushing prior pending bytes before overflowing, before blocking calls, and at EOF; return `0` metrics and `1.0` ratios on empty request lists.
