using System;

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
        public FileDescriptorTable(int softLimit, int hardLimit)
        {
            throw new NotImplementedException("TODO: implement FileDescriptorTable");
        }

        public int Open(string path, string kind = "file")
        {
            throw new NotImplementedException("TODO: implement Open");
        }

        public int Dup(int oldFd)
        {
            throw new NotImplementedException("TODO: implement Dup");
        }

        public CloseResult Close(int fd)
        {
            throw new NotImplementedException("TODO: implement Close");
        }

        public void SetSoftLimit(int newLimit)
        {
            throw new NotImplementedException("TODO: implement SetSoftLimit");
        }

        public FdTableStats Stats()
        {
            throw new NotImplementedException("TODO: implement Stats");
        }
    }
}
