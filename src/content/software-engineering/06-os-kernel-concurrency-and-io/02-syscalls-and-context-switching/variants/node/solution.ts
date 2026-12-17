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

function assertPositiveFinite(v: unknown, label: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) {
    throw new Error(`${label} must be a finite number > 0`);
  }
  return v;
}

function assertNonNegFinite(v: unknown, label: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
    throw new Error(`${label} must be a finite number >= 0`);
  }
  return v;
}

function assertIntRange(v: unknown, min: number, max: number, label: string): number {
  if (!Number.isSafeInteger(v) || (v as number) < min || (v as number) > max) {
    throw new Error(`${label} must be an integer between ${min} and ${max}`);
  }
  return v as number;
}

export function simulateSyscallWorkload(
  config: SyscallConfig,
  requests: SyscallRequest[],
): SyscallComparison {
  if (!config || typeof config !== 'object') {
    throw new Error('config must be an object');
  }
  if (!Array.isArray(requests)) {
    throw new Error('requests must be an array');
  }

  const modeSwitchNs = assertPositiveFinite(config.modeSwitchNs, 'modeSwitchNs');
  const contextSwitchNs = assertPositiveFinite(config.contextSwitchNs, 'contextSwitchNs');
  const cacheRefillPenaltyNs = assertNonNegFinite(config.cacheRefillPenaltyNs, 'cacheRefillPenaltyNs');
  const perByteCopyNs = assertNonNegFinite(config.perByteCopyNs, 'perByteCopyNs');
  const batchBufferBytes = assertIntRange(config.batchBufferBytes, 1, 10_000_000, 'batchBufferBytes');
  const maxPendingOps = assertIntRange(config.maxPendingOps, 1, 100_000, 'maxPendingOps');

  let totalBytes = 0;
  let unbufSyscalls = 0;
  let unbufCtx = 0;
  let unbufLatency = 0;

  let batchSyscalls = 0;
  let batchCtx = 0;
  let batchLatency = 0;
  let bufferedBytes = 0;
  let bufferedOps = 0;

  const flushBatch = (): void => {
    if (bufferedBytes > 0) {
      batchSyscalls++;
      batchLatency += 2 * modeSwitchNs + bufferedBytes * perByteCopyNs;
      bufferedBytes = 0;
      bufferedOps = 0;
    }
  };

  for (const req of requests) {
    if (!req || typeof req !== 'object') {
      throw new Error('request must be an object');
    }
    const bytes = assertIntRange(req.bytes, 1, 10_000_000, 'request.bytes');
    if (typeof req.forcesContextSwitch !== 'boolean') {
      throw new Error('request.forcesContextSwitch must be a boolean');
    }

    totalBytes += bytes;
    unbufSyscalls++;
    unbufLatency += 2 * modeSwitchNs + bytes * perByteCopyNs;
    if (req.forcesContextSwitch) {
      unbufCtx++;
      unbufLatency += contextSwitchNs + cacheRefillPenaltyNs;
    }

    if (req.forcesContextSwitch) {
      flushBatch();
      batchSyscalls++;
      batchCtx++;
      batchLatency +=
        2 * modeSwitchNs + bytes * perByteCopyNs + contextSwitchNs + cacheRefillPenaltyNs;
    } else {
      if (
        bufferedBytes > 0 &&
        (bufferedBytes + bytes > batchBufferBytes || bufferedOps >= maxPendingOps)
      ) {
        flushBatch();
      }
      bufferedBytes += bytes;
      bufferedOps++;
      if (bufferedBytes >= batchBufferBytes || bufferedOps >= maxPendingOps) {
        flushBatch();
      }
    }
  }

  flushBatch();

  const syscallReductionRatio = batchSyscalls === 0 ? 1 : unbufSyscalls / batchSyscalls;
  const latencySpeedupRatio = batchLatency === 0 ? 1 : unbufLatency / batchLatency;

  return {
    totalBytes,
    unbuffered: {
      syscalls: unbufSyscalls,
      contextSwitches: unbufCtx,
      totalLatencyNs: unbufLatency,
    },
    batched: {
      syscalls: batchSyscalls,
      contextSwitches: batchCtx,
      totalLatencyNs: batchLatency,
    },
    syscallReductionRatio,
    latencySpeedupRatio,
  };
}
