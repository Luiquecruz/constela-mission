using System;
using System.Collections.Generic;

public sealed record MutexState(string? Owner, IReadOnlyList<string> Waiters);

public sealed record SemaphoreState(int Permits, int MaxPermits, IReadOnlyList<string> Waiters);

public sealed record SpinVsSleepConfig(
    double HoldDurationNs,
    double ContextSwitchNs,
    double SpinPollNs
);

public sealed record SpinVsSleepResult(
    double SpinCpuBurnNs,
    double SpinWakeupLatencyNs,
    double SleepCpuBurnNs,
    double SleepWakeupLatencyNs,
    string Recommended
);

public sealed class Mutex
{
    public bool TryLock(string threadId)
    {
        throw new NotImplementedException();
    }

    public string Lock(string threadId)
    {
        throw new NotImplementedException();
    }

    public string? Unlock(string threadId)
    {
        throw new NotImplementedException();
    }

    public MutexState State()
    {
        throw new NotImplementedException();
    }
}

public sealed class CountingSemaphore
{
    public CountingSemaphore(int maxPermits, int initialPermits)
    {
        throw new NotImplementedException();
    }

    public string Acquire(string threadId)
    {
        throw new NotImplementedException();
    }

    public string? Release()
    {
        throw new NotImplementedException();
    }

    public SemaphoreState State()
    {
        throw new NotImplementedException();
    }
}

public static class SyncBench
{
    public static SpinVsSleepResult CompareSpinVsSleep(SpinVsSleepConfig config)
    {
        throw new NotImplementedException();
    }
}
