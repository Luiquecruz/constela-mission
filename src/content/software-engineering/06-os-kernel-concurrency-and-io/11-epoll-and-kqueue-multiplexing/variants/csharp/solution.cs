using System;
using System.Collections.Generic;

namespace Dojo
{
    public sealed record ReadyEvent(int Fd, int UnreadBytes, string TriggerMode);

    public sealed record ReadResult(int DrainedBytes, int RemainingBytes);

    public sealed record EpollStats(
        int RegisteredCount,
        int ReadyCount,
        int TotalReadyScans,
        int TotalPollEquivalentScans
    );

    public sealed class EpollSimulator
    {
        private sealed class FdEntry
        {
            public int Fd { get; }
            public string TriggerMode { get; }
            public int UnreadBytes { get; set; }
            public bool EdgeArmed { get; set; }

            public FdEntry(int fd, string triggerMode)
            {
                Fd = fd;
                TriggerMode = triggerMode;
            }
        }

        private readonly Dictionary<int, FdEntry> _entries = new();
        private int _totalReadyScans;
        private int _totalPollEquivalentScans;

        private static bool IsEligible(FdEntry entry)
        {
            if (entry.UnreadBytes <= 0)
            {
                return false;
            }
            return string.Equals(entry.TriggerMode, "level", StringComparison.Ordinal) || entry.EdgeArmed;
        }

        private FdEntry GetEntry(int fd)
        {
            if (fd < 0)
            {
                throw new ArgumentOutOfRangeException(nameof(fd), "fd must be non-negative");
            }
            if (!_entries.TryGetValue(fd, out var entry))
            {
                throw new InvalidOperationException($"fd {fd} is not registered");
            }
            return entry;
        }

        public void Register(int fd, string triggerMode = "level")
        {
            if (fd < 0)
            {
                throw new ArgumentOutOfRangeException(nameof(fd), "fd must be non-negative");
            }
            if (!string.Equals(triggerMode, "level", StringComparison.Ordinal) &&
                !string.Equals(triggerMode, "edge", StringComparison.Ordinal))
            {
                throw new ArgumentException($"unsupported triggerMode: {triggerMode}", nameof(triggerMode));
            }
            if (_entries.ContainsKey(fd))
            {
                throw new InvalidOperationException($"fd {fd} is already registered");
            }
            _entries[fd] = new FdEntry(fd, triggerMode);
        }

        public void Unregister(int fd)
        {
            if (fd < 0)
            {
                throw new ArgumentOutOfRangeException(nameof(fd), "fd must be non-negative");
            }
            if (!_entries.Remove(fd))
            {
                throw new InvalidOperationException($"fd {fd} is not registered");
            }
        }

        public void PushData(int fd, int bytes)
        {
            if (bytes <= 0)
            {
                throw new ArgumentOutOfRangeException(nameof(bytes), "bytes must be positive");
            }
            var entry = GetEntry(fd);
            entry.UnreadBytes += bytes;
            entry.EdgeArmed = true;
        }

        public ReadResult Read(int fd, int maxBytes)
        {
            if (maxBytes <= 0)
            {
                throw new ArgumentOutOfRangeException(nameof(maxBytes), "maxBytes must be positive");
            }
            var entry = GetEntry(fd);
            int drained = Math.Min(entry.UnreadBytes, maxBytes);
            entry.UnreadBytes -= drained;
            if (entry.UnreadBytes == 0)
            {
                entry.EdgeArmed = false;
            }
            return new ReadResult(drained, entry.UnreadBytes);
        }

        public ReadyEvent[] Wait(int maxEvents)
        {
            if (maxEvents <= 0)
            {
                throw new ArgumentOutOfRangeException(nameof(maxEvents), "maxEvents must be positive");
            }

            var eligible = new List<FdEntry>();
            foreach (var entry in _entries.Values)
            {
                if (IsEligible(entry))
                {
                    eligible.Add(entry);
                }
            }
            eligible.Sort((a, b) => a.Fd.CompareTo(b.Fd));

            int count = Math.Min(maxEvents, eligible.Count);
            var delivered = new ReadyEvent[count];
            for (int i = 0; i < count; i++)
            {
                var entry = eligible[i];
                if (string.Equals(entry.TriggerMode, "edge", StringComparison.Ordinal))
                {
                    entry.EdgeArmed = false;
                }
                delivered[i] = new ReadyEvent(entry.Fd, entry.UnreadBytes, entry.TriggerMode);
            }

            _totalReadyScans += count;
            _totalPollEquivalentScans += _entries.Count;
            return delivered;
        }

        public EpollStats Stats()
        {
            int readyCount = 0;
            foreach (var entry in _entries.Values)
            {
                if (IsEligible(entry))
                {
                    readyCount += 1;
                }
            }
            return new EpollStats(
                _entries.Count,
                readyCount,
                _totalReadyScans,
                _totalPollEquivalentScans
            );
        }
    }
}
