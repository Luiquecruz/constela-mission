using System;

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
        public void Register(int fd, string triggerMode = "level")
        {
            throw new NotImplementedException("TODO: implement Register");
        }

        public void Unregister(int fd)
        {
            throw new NotImplementedException("TODO: implement Unregister");
        }

        public void PushData(int fd, int bytes)
        {
            throw new NotImplementedException("TODO: implement PushData");
        }

        public ReadResult Read(int fd, int maxBytes)
        {
            throw new NotImplementedException("TODO: implement Read");
        }

        public ReadyEvent[] Wait(int maxEvents)
        {
            throw new NotImplementedException("TODO: implement Wait");
        }

        public EpollStats Stats()
        {
            throw new NotImplementedException("TODO: implement Stats");
        }
    }
}
