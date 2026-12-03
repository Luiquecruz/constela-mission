using System;

namespace Dojo
{
    public sealed record AcquireResult(string Status, bool Deadlocked, string[]? Cycle);

    public sealed class LockManager
    {
        public LockManager(bool enforceLockOrder = false)
        {
        }

        public AcquireResult Acquire(string threadId, string lockId)
        {
            throw new NotImplementedException("TODO: implement LockManager.Acquire");
        }

        public string? Release(string threadId, string lockId)
        {
            throw new NotImplementedException("TODO: implement LockManager.Release");
        }

        public string[][] DetectDeadlocks()
        {
            throw new NotImplementedException("TODO: implement LockManager.DetectDeadlocks");
        }
    }
}
