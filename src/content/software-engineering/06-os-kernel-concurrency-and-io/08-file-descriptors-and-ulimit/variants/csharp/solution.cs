using System;
using System.Collections.Generic;

namespace Dojo
{
    public sealed record CloseResult(int ClosedFd, bool UnderlyingReleased);

    public sealed record FdTableStats(
        int SoftLimit,
        int HardLimit,
        int OpenFdCount,
        int ActiveOfdCount,
        int? LowestFreeFd
    );

    public sealed class FileDescriptorTable
    {
        private sealed class OfdEntry
        {
            public string Path { get; }
            public string Kind { get; }
            public int RefCount { get; set; }

            public OfdEntry(string path, string kind, int refCount)
            {
                Path = path;
                Kind = kind;
                RefCount = refCount;
            }
        }

        private const int MaxHardLimit = 65536;
        private static readonly HashSet<string> ValidKinds = new(StringComparer.Ordinal)
        {
            "file",
            "socket",
            "pipe",
            "tty"
        };

        private int _softLimit;
        private readonly int _hardLimit;
        private int _nextOfdId = 1;
        private readonly Dictionary<int, int> _fdToOfd = new();
        private readonly Dictionary<int, OfdEntry> _ofds = new();

        public FileDescriptorTable(int softLimit, int hardLimit)
        {
            if (softLimit < 3 || hardLimit < softLimit || hardLimit > MaxHardLimit)
            {
                throw new ArgumentOutOfRangeException(
                    nameof(softLimit),
                    "limits must satisfy 3 <= softLimit <= hardLimit <= 65536"
                );
            }

            _softLimit = softLimit;
            _hardLimit = hardLimit;

            AllocateStdio(0, "/dev/stdin");
            AllocateStdio(1, "/dev/stdout");
            AllocateStdio(2, "/dev/stderr");
        }

        private void AllocateStdio(int fd, string path)
        {
            int ofdId = _nextOfdId++;
            _ofds[ofdId] = new OfdEntry(path, "tty", 1);
            _fdToOfd[fd] = ofdId;
        }

        private int? FindLowestFreeFd()
        {
            for (int fd = 0; fd < _softLimit; fd++)
            {
                if (!_fdToOfd.ContainsKey(fd))
                {
                    return fd;
                }
            }
            return null;
        }

        public int Open(string path, string kind = "file")
        {
            if (string.IsNullOrWhiteSpace(path))
            {
                throw new ArgumentException("path must be a non-empty string", nameof(path));
            }
            if (!ValidKinds.Contains(kind))
            {
                throw new ArgumentException($"unsupported descriptor kind: {kind}", nameof(kind));
            }

            int? fd = FindLowestFreeFd();
            if (!fd.HasValue)
            {
                throw new InvalidOperationException($"EMFILE: too many open files (softLimit={_softLimit})");
            }

            int ofdId = _nextOfdId++;
            _ofds[ofdId] = new OfdEntry(path, kind, 1);
            _fdToOfd[fd.Value] = ofdId;
            return fd.Value;
        }

        public int Dup(int oldFd)
        {
            if (!_fdToOfd.TryGetValue(oldFd, out int ofdId))
            {
                throw new InvalidOperationException($"EBADF: bad file descriptor {oldFd}");
            }

            int? newFd = FindLowestFreeFd();
            if (!newFd.HasValue)
            {
                throw new InvalidOperationException($"EMFILE: too many open files (softLimit={_softLimit})");
            }

            _ofds[ofdId].RefCount += 1;
            _fdToOfd[newFd.Value] = ofdId;
            return newFd.Value;
        }

        public CloseResult Close(int fd)
        {
            if (!_fdToOfd.TryGetValue(fd, out int ofdId))
            {
                throw new InvalidOperationException($"EBADF: bad file descriptor {fd}");
            }

            _fdToOfd.Remove(fd);
            var ofd = _ofds[ofdId];
            ofd.RefCount -= 1;

            bool released = false;
            if (ofd.RefCount == 0)
            {
                _ofds.Remove(ofdId);
                released = true;
            }

            return new CloseResult(fd, released);
        }

        public void SetSoftLimit(int newLimit)
        {
            if (newLimit < 3 || newLimit > _hardLimit)
            {
                throw new ArgumentOutOfRangeException(
                    nameof(newLimit),
                    $"newLimit must be between 3 and hardLimit ({_hardLimit})"
                );
            }
            _softLimit = newLimit;
        }

        public FdTableStats Stats()
        {
            return new FdTableStats(
                _softLimit,
                _hardLimit,
                _fdToOfd.Count,
                _ofds.Count,
                FindLowestFreeFd()
            );
        }
    }
}
