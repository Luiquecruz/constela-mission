using System;

namespace Dojo
{
    public sealed record EventLoopConfig(
        int MaxMicrotasksPerTurn,
        int HighWaterMark,
        int LowWaterMark
    );

    public sealed record ExecutedCallback(string Phase, string Id);

    public sealed record WriteStreamResult(int BufferedBytes, bool ApplyBackpressure);

    public sealed record ConsumeStreamResult(int DrainedBytes, int BufferedBytes, bool ApplyBackpressure);

    public sealed record TickReport(
        int Tick,
        ExecutedCallback[] Executed,
        int MicrotasksRun,
        bool MicrotaskBudgetHit,
        int PendingMicrotasks,
        bool BackpressureActive
    );

    public sealed class EventLoopEngine
    {
        public EventLoopEngine(EventLoopConfig config)
        {
            throw new NotImplementedException("TODO: implement EventLoopEngine");
        }

        public void ScheduleTimer(string id, int dueTick)
        {
            throw new NotImplementedException("TODO: implement ScheduleTimer");
        }

        public void EnqueueIo(string id)
        {
            throw new NotImplementedException("TODO: implement EnqueueIo");
        }

        public void EnqueueCheck(string id)
        {
            throw new NotImplementedException("TODO: implement EnqueueCheck");
        }

        public void EnqueueClose(string id)
        {
            throw new NotImplementedException("TODO: implement EnqueueClose");
        }

        public void EnqueueMicrotask(string id)
        {
            throw new NotImplementedException("TODO: implement EnqueueMicrotask");
        }

        public WriteStreamResult WriteStream(int bytes)
        {
            throw new NotImplementedException("TODO: implement WriteStream");
        }

        public ConsumeStreamResult ConsumeStream(int bytes)
        {
            throw new NotImplementedException("TODO: implement ConsumeStream");
        }

        public TickReport RunTick(int currentTick)
        {
            throw new NotImplementedException("TODO: implement RunTick");
        }
    }
}
