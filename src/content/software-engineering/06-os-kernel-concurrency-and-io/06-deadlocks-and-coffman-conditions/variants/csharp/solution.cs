using System;
using System.Collections.Generic;

namespace Dojo
{
    public sealed record AcquireResult(string Status, bool Deadlocked, string[]? Cycle);

    public sealed class LockManager
    {
        private readonly bool _enforceLockOrder;
        private readonly Dictionary<string, string> _owners = new();
        private readonly Dictionary<string, Queue<string>> _waiters = new();
        private readonly Dictionary<string, HashSet<string>> _heldLocks = new();
        private readonly Dictionary<string, string> _waitingOn = new();

        public LockManager(bool enforceLockOrder = false)
        {
            _enforceLockOrder = enforceLockOrder;
        }

        private static string ValidateId(string value, string paramName)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                throw new ArgumentException($"{paramName} must be a non-empty string", paramName);
            }
            return value;
        }

        private static string[] RotateCycle(List<string> path, int startIndex)
        {
            int len = path.Count - startIndex;
            string[] slice = new string[len];
            int minIdx = 0;
            for (int i = 0; i < len; i++)
            {
                slice[i] = path[startIndex + i];
                if (i > 0 && string.CompareOrdinal(slice[i], slice[minIdx]) < 0)
                {
                    minIdx = i;
                }
            }

            if (minIdx == 0)
            {
                return slice;
            }

            string[] rotated = new string[len];
            for (int i = 0; i < len; i++)
            {
                rotated[i] = slice[(minIdx + i) % len];
            }
            return rotated;
        }

        private string[]? TraceCycleFrom(string startThread)
        {
            var visited = new Dictionary<string, int>();
            var path = new List<string>();
            string? curr = startThread;

            while (curr != null)
            {
                if (visited.TryGetValue(curr, out int idx))
                {
                    return RotateCycle(path, idx);
                }

                visited[curr] = path.Count;
                path.Add(curr);

                if (!_waitingOn.TryGetValue(curr, out string? waitLock))
                {
                    return null;
                }

                if (!_owners.TryGetValue(waitLock, out string? nextOwner))
                {
                    return null;
                }

                curr = nextOwner;
            }

            return null;
        }

        public AcquireResult Acquire(string threadId, string lockId)
        {
            string tid = ValidateId(threadId, nameof(threadId));
            string lid = ValidateId(lockId, nameof(lockId));

            if (_waitingOn.ContainsKey(tid))
            {
                throw new InvalidOperationException($"thread '{tid}' is already blocked waiting on a lock");
            }

            if (_heldLocks.TryGetValue(tid, out var heldSet) && heldSet.Contains(lid))
            {
                throw new InvalidOperationException($"thread '{tid}' already holds lock '{lid}'");
            }

            if (_enforceLockOrder && heldSet != null)
            {
                foreach (string existing in heldSet)
                {
                    if (string.CompareOrdinal(lid, existing) <= 0)
                    {
                        throw new InvalidOperationException(
                            $"lock order violation: cannot acquire '{lid}' while holding '{existing}'"
                        );
                    }
                }
            }

            if (!_owners.ContainsKey(lid))
            {
                _owners[lid] = tid;
                if (heldSet == null)
                {
                    heldSet = new HashSet<string>();
                    _heldLocks[tid] = heldSet;
                }
                heldSet.Add(lid);
                return new AcquireResult("acquired", false, null);
            }

            if (!_waiters.TryGetValue(lid, out var queue))
            {
                queue = new Queue<string>();
                _waiters[lid] = queue;
            }
            queue.Enqueue(tid);
            _waitingOn[tid] = lid;

            string[]? cycle = TraceCycleFrom(tid);
            return new AcquireResult("blocked", cycle != null, cycle);
        }

        public string? Release(string threadId, string lockId)
        {
            string tid = ValidateId(threadId, nameof(threadId));
            string lid = ValidateId(lockId, nameof(lockId));

            if (!_owners.TryGetValue(lid, out string? owner) || !string.Equals(owner, tid, StringComparison.Ordinal))
            {
                throw new InvalidOperationException($"thread '{tid}' does not own lock '{lid}'");
            }

            if (_heldLocks.TryGetValue(tid, out var heldSet))
            {
                heldSet.Remove(lid);
                if (heldSet.Count == 0)
                {
                    _heldLocks.Remove(tid);
                }
            }

            if (_waiters.TryGetValue(lid, out var queue) && queue.Count > 0)
            {
                string nextTid = queue.Dequeue();
                if (queue.Count == 0)
                {
                    _waiters.Remove(lid);
                }
                _waitingOn.Remove(nextTid);
                _owners[lid] = nextTid;

                if (!_heldLocks.TryGetValue(nextTid, out var nextHeld))
                {
                    nextHeld = new HashSet<string>();
                    _heldLocks[nextTid] = nextHeld;
                }
                nextHeld.Add(lid);
                return nextTid;
            }

            _owners.Remove(lid);
            return null;
        }

        private static int CompareCycles(string[] a, string[] b)
        {
            int minLen = Math.Min(a.Length, b.Length);
            for (int i = 0; i < minLen; i++)
            {
                int cmp = string.CompareOrdinal(a[i], b[i]);
                if (cmp != 0)
                {
                    return cmp;
                }
            }
            return a.Length.CompareTo(b.Length);
        }

        public string[][] DetectDeadlocks()
        {
            var waitingThreads = new List<string>(_waitingOn.Keys);
            waitingThreads.Sort(string.CompareOrdinal);

            var unique = new List<string[]>();
            var seenKeys = new HashSet<string>();

            foreach (string tid in waitingThreads)
            {
                string[]? cycle = TraceCycleFrom(tid);
                if (cycle == null)
                {
                    continue;
                }

                string key = string.Join("\u001f", cycle);
                if (seenKeys.Add(key))
                {
                    unique.Add(cycle);
                }
            }

            unique.Sort(CompareCycles);
            return unique.ToArray();
        }
    }
}
