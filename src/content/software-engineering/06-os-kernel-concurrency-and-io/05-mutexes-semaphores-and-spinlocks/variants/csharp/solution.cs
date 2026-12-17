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
    private string? _owner;
    private readonly List<string> _waiters = new();

    private static void RequireThreadId(string threadId)
    {
        if (string.IsNullOrWhiteSpace(threadId))
        {
            throw new ArgumentException("threadId must be non-empty", nameof(threadId));
        }
    }

    private bool ContainsWaiter(string threadId)
    {
        for (int i = 0; i < _waiters.Count; i++)
        {
            if (string.Equals(_waiters[i], threadId, StringComparison.Ordinal))
            {
                return true;
            }
        }
        return false;
    }

    public bool TryLock(string threadId)
    {
        RequireThreadId(threadId);
        if (string.Equals(_owner, threadId, StringComparison.Ordinal) || ContainsWaiter(threadId))
        {
            throw new InvalidOperationException($"Thread {threadId} already holds or waits on this mutex");
        }
        if (_owner is null)
        {
            _owner = threadId;
            return true;
        }
        return false;
    }

    public string Lock(string threadId)
    {
        RequireThreadId(threadId);
        if (string.Equals(_owner, threadId, StringComparison.Ordinal) || ContainsWaiter(threadId))
        {
            throw new InvalidOperationException($"Thread {threadId} already holds or waits on this mutex");
        }
        if (_owner is null)
        {
            _owner = threadId;
            return "acquired";
        }
        _waiters.Add(threadId);
        return "queued";
    }

    public string? Unlock(string threadId)
    {
        RequireThreadId(threadId);
        if (!string.Equals(_owner, threadId, StringComparison.Ordinal))
        {
            throw new InvalidOperationException($"Thread {threadId} does not own this mutex");
        }
        if (_waiters.Count > 0)
        {
            string next = _waiters[0];
            _waiters.RemoveAt(0);
            _owner = next;
            return next;
        }
        _owner = null;
        return null;
    }

    public MutexState State()
    {
        return new MutexState(_owner, _waiters.ToArray());
    }
}

public sealed class CountingSemaphore
{
    private readonly int _maxPermits;
    private int _permits;
    private readonly List<string> _waiters = new();

    public CountingSemaphore(int maxPermits, int initialPermits)
    {
        if (maxPermits < 1 || maxPermits > 100_000)
        {
            throw new ArgumentOutOfRangeException(nameof(maxPermits), "maxPermits must be 1..100,000");
        }
        if (initialPermits < 0 || initialPermits > maxPermits)
        {
            throw new ArgumentOutOfRangeException(nameof(initialPermits), "initialPermits must be 0..maxPermits");
        }
        _maxPermits = maxPermits;
        _permits = initialPermits;
    }

    public string Acquire(string threadId)
    {
        if (string.IsNullOrWhiteSpace(threadId))
        {
            throw new ArgumentException("threadId must be non-empty", nameof(threadId));
        }
        for (int i = 0; i < _waiters.Count; i++)
        {
            if (string.Equals(_waiters[i], threadId, StringComparison.Ordinal))
            {
                throw new InvalidOperationException($"Thread {threadId} is already waiting on semaphore");
            }
        }
        if (_permits > 0)
        {
            _permits--;
            return "acquired";
        }
        _waiters.Add(threadId);
        return "queued";
    }

    public string? Release()
    {
        if (_waiters.Count > 0)
        {
            string next = _waiters[0];
            _waiters.RemoveAt(0);
            return next;
        }
        if (_permits >= _maxPermits)
        {
            throw new InvalidOperationException("Semaphore permits cannot exceed maxPermits");
        }
        _permits++;
        return null;
    }

    public SemaphoreState State()
    {
        return new SemaphoreState(_permits, _maxPermits, _waiters.ToArray());
    }
}

public static class SyncBench
{
    private static void RequirePositive(double val, string name)
    {
        if (!double.IsFinite(val) || val <= 0.0)
        {
            throw new ArgumentOutOfRangeException(name, $"{name} must be finite > 0");
        }
    }

    public static SpinVsSleepResult CompareSpinVsSleep(SpinVsSleepConfig config)
    {
        if (config is null)
        {
            throw new ArgumentNullException(nameof(config));
        }
        RequirePositive(config.HoldDurationNs, nameof(config.HoldDurationNs));
        RequirePositive(config.ContextSwitchNs, nameof(config.ContextSwitchNs));
        RequirePositive(config.SpinPollNs, nameof(config.SpinPollNs));

        double spinBurn = Math.Ceiling(config.HoldDurationNs / config.SpinPollNs) * config.SpinPollNs;
        double sleepBurn = 2.0 * config.ContextSwitchNs;
        double sleepWake = config.HoldDurationNs + sleepBurn;
        string rec = spinBurn < sleepBurn ? "spinlock" : "mutex";

        return new SpinVsSleepResult(spinBurn, spinBurn, sleepBurn, sleepWake, rec);
    }
}
