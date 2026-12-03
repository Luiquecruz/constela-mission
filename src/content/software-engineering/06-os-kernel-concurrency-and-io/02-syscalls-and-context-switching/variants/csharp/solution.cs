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
    private static void CheckFinite(double val, bool strictlyPos, string name)
    {
        if (!double.IsFinite(val) || (strictlyPos ? val <= 0.0 : val < 0.0))
        {
            throw new ArgumentOutOfRangeException(name, $"{name} is invalid");
        }
    }

    public static SyscallComparison SimulateSyscallWorkload(
        SyscallConfig config,
        IReadOnlyList<SyscallRequest> requests
    )
    {
        if (config is null)
        {
            throw new ArgumentNullException(nameof(config));
        }
        if (requests is null)
        {
            throw new ArgumentNullException(nameof(requests));
        }

        CheckFinite(config.ModeSwitchNs, true, nameof(config.ModeSwitchNs));
        CheckFinite(config.ContextSwitchNs, true, nameof(config.ContextSwitchNs));
        CheckFinite(config.CacheRefillPenaltyNs, false, nameof(config.CacheRefillPenaltyNs));
        CheckFinite(config.PerByteCopyNs, false, nameof(config.PerByteCopyNs));

        if (config.BatchBufferBytes < 1 || config.BatchBufferBytes > 10_000_000)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "BatchBufferBytes must be 1..10,000,000");
        }
        if (config.MaxPendingOps < 1 || config.MaxPendingOps > 100_000)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "MaxPendingOps must be 1..100,000");
        }

        long totalBytes = 0L;
        int unbufSys = 0;
        int unbufCtx = 0;
        double unbufLat = 0.0;

        int batchSys = 0;
        int batchCtx = 0;
        double batchLat = 0.0;
        long bufferedBytes = 0L;
        int bufferedOps = 0;

        void FlushBatch()
        {
            if (bufferedBytes > 0L)
            {
                batchSys++;
                batchLat += (2.0 * config.ModeSwitchNs) + (bufferedBytes * config.PerByteCopyNs);
                bufferedBytes = 0L;
                bufferedOps = 0;
            }
        }

        for (int i = 0; i < requests.Count; i++)
        {
            var req = requests[i] ?? throw new ArgumentException("Request cannot be null");
            if (req.Bytes < 1 || req.Bytes > 10_000_000)
            {
                throw new ArgumentOutOfRangeException(nameof(requests), "Request bytes must be 1..10,000,000");
            }

            totalBytes += req.Bytes;
            unbufSys++;
            unbufLat += (2.0 * config.ModeSwitchNs) + (req.Bytes * config.PerByteCopyNs);
            if (req.ForcesContextSwitch)
            {
                unbufCtx++;
                unbufLat += config.ContextSwitchNs + config.CacheRefillPenaltyNs;
            }

            if (req.ForcesContextSwitch)
            {
                FlushBatch();
                batchSys++;
                batchCtx++;
                batchLat +=
                    (2.0 * config.ModeSwitchNs)
                    + (req.Bytes * config.PerByteCopyNs)
                    + config.ContextSwitchNs
                    + config.CacheRefillPenaltyNs;
            }
            else
            {
                if (
                    bufferedBytes > 0L
                    && (bufferedBytes + req.Bytes > config.BatchBufferBytes || bufferedOps >= config.MaxPendingOps)
                )
                {
                    FlushBatch();
                }
                bufferedBytes += req.Bytes;
                bufferedOps++;
                if (bufferedBytes >= config.BatchBufferBytes || bufferedOps >= config.MaxPendingOps)
                {
                    FlushBatch();
                }
            }
        }

        FlushBatch();

        double sysRatio = batchSys == 0 ? 1.0 : (double)unbufSys / batchSys;
        double latRatio = batchLat == 0.0 ? 1.0 : unbufLat / batchLat;

        return new SyscallComparison(
            totalBytes,
            new SyscallModeStats(unbufSys, unbufCtx, unbufLat),
            new SyscallModeStats(batchSys, batchCtx, batchLat),
            sysRatio,
            latRatio
        );
    }
}
