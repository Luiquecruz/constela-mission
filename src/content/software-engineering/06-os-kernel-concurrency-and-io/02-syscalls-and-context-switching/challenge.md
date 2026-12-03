Implement `simulateSyscallWorkload(config: SyscallConfig, requests: SyscallRequest[]): SyscallComparison` in TypeScript to compare unbuffered per-request syscalls against user-space batching:

- **Validation**:
  - `config`: finite `modeSwitchNs > 0`, `contextSwitchNs > 0`, `cacheRefillPenaltyNs >= 0`, `perByteCopyNs >= 0`, integer `batchBufferBytes` (`1..10,000,000`), integer `maxPendingOps` (`1..100,000`).
  - `requests`: array of `{ bytes: number; forcesContextSwitch: boolean }` (`bytes` safe integer `1..10,000,000`).
- **Unbuffered Mode**:
  - Every request issues `1` syscall paying `2 * modeSwitchNs + req.bytes * perByteCopyNs`. If `req.forcesContextSwitch`, increment `contextSwitches` and add `contextSwitchNs + cacheRefillPenaltyNs`.
- **Batched Mode** (flushes pay `2 * modeSwitchNs + bytes * perByteCopyNs`):
  - For each request:
    - If `req.forcesContextSwitch`: flush any non-empty buffered batch first, then execute this request individually as `1` syscall (paying `2 * modeSwitchNs + req.bytes * perByteCopyNs + contextSwitchNs + cacheRefillPenaltyNs`, `contextSwitches += 1`).
    - Else (non-blocking): if `bufferedBytes > 0 && (bufferedBytes + req.bytes > batchBufferBytes || bufferedOps >= maxPendingOps)`, flush buffered batch first; then add `req.bytes` to `bufferedBytes` and `bufferedOps += 1` (if `bufferedBytes >= batchBufferBytes || bufferedOps >= maxPendingOps`, flush immediately).
  - After all requests finish, flush any remaining trailing `bufferedBytes > 0`.
- **Output**: `{ totalBytes, unbuffered: { syscalls, contextSwitches, totalLatencyNs }, batched: { syscalls, contextSwitches, totalLatencyNs }, syscallReductionRatio, latencySpeedupRatio }` (when `requests` is empty, counts/bytes/latencies are `0` and both ratios return `1`).
