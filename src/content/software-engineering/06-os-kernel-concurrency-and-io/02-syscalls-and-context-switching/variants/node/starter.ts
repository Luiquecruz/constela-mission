export interface SyscallConfig {
  modeSwitchNs: number;
  contextSwitchNs: number;
  cacheRefillPenaltyNs: number;
  perByteCopyNs: number;
  batchBufferBytes: number;
  maxPendingOps: number;
}

export interface SyscallRequest {
  bytes: number;
  forcesContextSwitch: boolean;
}

export interface SyscallModeStats {
  syscalls: number;
  contextSwitches: number;
  totalLatencyNs: number;
}

export interface SyscallComparison {
  totalBytes: number;
  unbuffered: SyscallModeStats;
  batched: SyscallModeStats;
  syscallReductionRatio: number;
  latencySpeedupRatio: number;
}

export function simulateSyscallWorkload(
  _config: SyscallConfig,
  _requests: SyscallRequest[],
): SyscallComparison {
  throw new Error('Not implemented');
}
