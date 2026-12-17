using System;
using System.Collections.Generic;

public sealed record SyscallConfig(
    double ModeSwitchNs,
    double ContextSwitchNs,
    double CacheRefillPenaltyNs,
    double PerByteCopyNs,
    int BatchBufferBytes,
    int MaxPendingOps
);

public sealed record SyscallRequest(int Bytes, bool ForcesContextSwitch);

public sealed record SyscallModeStats(int Syscalls, int ContextSwitches, double TotalLatencyNs);

public sealed record SyscallComparison(
    long TotalBytes,
    SyscallModeStats Unbuffered,
    SyscallModeStats Batched,
    double SyscallReductionRatio,
    double LatencySpeedupRatio
);

public static class SyscallProfiler
{
    public static SyscallComparison SimulateSyscallWorkload(
        SyscallConfig config,
        IReadOnlyList<SyscallRequest> requests
    )
    {
        throw new NotImplementedException();
    }
}
