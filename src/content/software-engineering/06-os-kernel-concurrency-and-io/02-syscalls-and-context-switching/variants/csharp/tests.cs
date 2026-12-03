using System;
using System.Collections.Generic;
using Dojo;

public static class SyscallProfilerTests
{
    private static readonly SyscallConfig BaseConfig = new(150.0, 2000.0, 3000.0, 0.5, 256, 4);

    [Test("reduces mode switches and latency by coalescing small writes into buffered syscalls")]
    public static void ReducesModeSwitchesViaBatching()
    {
        var reqs = new List<SyscallRequest>();
        for (int i = 0; i < 8; i++)
        {
            reqs.Add(new SyscallRequest(64, false));
        }

        var res = SyscallProfiler.SimulateSyscallWorkload(BaseConfig, reqs);
        Assert.Equal(512L, res.TotalBytes);
        Assert.Equal(new SyscallModeStats(8, 0, 2656.0), res.Unbuffered);
        Assert.Equal(new SyscallModeStats(2, 0, 856.0), res.Batched);
        Assert.Equal(4.0, res.SyscallReductionRatio, 1e-9);
        Assert.Equal(2656.0 / 856.0, res.LatencySpeedupRatio, 1e-9);
    }

    // beginner mistake: forgetting to flush trailing buffered bytes at the end of the request stream
    [Test("flushes trailing partial batches cleanly at the end of the request stream")]
    public static void FlushesTrailingPartialBatch()
    {
        var reqs = new[]
        {
            new SyscallRequest(100, false),
            new SyscallRequest(100, false),
            new SyscallRequest(100, false),
        };

        var res = SyscallProfiler.SimulateSyscallWorkload(BaseConfig, reqs);
        Assert.Equal(300L, res.TotalBytes);
        Assert.Equal(new SyscallModeStats(2, 0, 750.0), res.Batched);
    }

    [Test("charges context switch and cache refill penalties whenever a request blocks")]
    public static void ChargesContextSwitchOnBlocking()
    {
        var reqs = new[]
        {
            new SyscallRequest(64, false),
            new SyscallRequest(64, false),
            new SyscallRequest(128, true),
        };

        var res = SyscallProfiler.SimulateSyscallWorkload(BaseConfig, reqs);
        Assert.Equal(3, res.Unbuffered.Syscalls);
        Assert.Equal(1, res.Unbuffered.ContextSwitches);
        Assert.Equal(2, res.Batched.Syscalls);
        Assert.Equal(1, res.Batched.ContextSwitches);
        Assert.Equal(5728.0, res.Batched.TotalLatencyNs, 1e-9);
    }

    [Test("handles empty streams cleanly and rejects invalid syscall configuration parameters")]
    public static void HandlesEmptyAndRejectsInvalid()
    {
        var empty = SyscallProfiler.SimulateSyscallWorkload(BaseConfig, Array.Empty<SyscallRequest>());
        Assert.Equal(0L, empty.TotalBytes);
        Assert.Equal(new SyscallModeStats(0, 0, 0.0), empty.Unbuffered);
        Assert.Equal(new SyscallModeStats(0, 0, 0.0), empty.Batched);
        Assert.Equal(1.0, empty.SyscallReductionRatio, 1e-9);
        Assert.Equal(1.0, empty.LatencySpeedupRatio, 1e-9);

        Assert.Throws<ArgumentOutOfRangeException>(() =>
            SyscallProfiler.SimulateSyscallWorkload(BaseConfig with { ModeSwitchNs = 0.0 }, Array.Empty<SyscallRequest>())
        );
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            SyscallProfiler.SimulateSyscallWorkload(BaseConfig with { BatchBufferBytes = 0 }, Array.Empty<SyscallRequest>())
        );
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            SyscallProfiler.SimulateSyscallWorkload(BaseConfig, new[] { new SyscallRequest(0, false) })
        );
    }
}
