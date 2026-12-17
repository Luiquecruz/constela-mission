using System;
using System.Collections.Generic;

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
        private readonly record struct TimerEntry(string Id, int DueTick, int Seq);

        private readonly int _maxMicrotasksPerTurn;
        private readonly int _highWaterMark;
        private readonly int _lowWaterMark;

        private int _timerSeq;
        private List<TimerEntry> _timers = new();
        private readonly Queue<string> _ioQueue = new();
        private readonly Queue<string> _checkQueue = new();
        private readonly Queue<string> _closeQueue = new();
        private readonly Queue<string> _microtasks = new();

        private int _bufferedBytes;
        private bool _backpressureActive;

        public EventLoopEngine(EventLoopConfig config)
        {
            if (config == null)
            {
                throw new ArgumentNullException(nameof(config));
            }
            if (config.MaxMicrotasksPerTurn <= 0)
            {
                throw new ArgumentOutOfRangeException(nameof(config), "MaxMicrotasksPerTurn must be positive");
            }
            if (config.HighWaterMark <= 0)
            {
                throw new ArgumentOutOfRangeException(nameof(config), "HighWaterMark must be positive");
            }
            if (config.LowWaterMark < 0 || config.LowWaterMark >= config.HighWaterMark)
            {
                throw new ArgumentOutOfRangeException(nameof(config), "LowWaterMark must be in [0, HighWaterMark)");
            }

            _maxMicrotasksPerTurn = config.MaxMicrotasksPerTurn;
            _highWaterMark = config.HighWaterMark;
            _lowWaterMark = config.LowWaterMark;
        }

        private static string ValidateId(string id)
        {
            if (string.IsNullOrWhiteSpace(id))
            {
                throw new ArgumentException("callback id must be a non-empty string", nameof(id));
            }
            return id;
        }

        public void ScheduleTimer(string id, int dueTick)
        {
            ValidateId(id);
            if (dueTick < 0)
            {
                throw new ArgumentOutOfRangeException(nameof(dueTick), "dueTick must be non-negative");
            }
            _timers.Add(new TimerEntry(id, dueTick, _timerSeq++));
        }

        public void EnqueueIo(string id)
        {
            _ioQueue.Enqueue(ValidateId(id));
        }

        public void EnqueueCheck(string id)
        {
            _checkQueue.Enqueue(ValidateId(id));
        }

        public void EnqueueClose(string id)
        {
            _closeQueue.Enqueue(ValidateId(id));
        }

        public void EnqueueMicrotask(string id)
        {
            _microtasks.Enqueue(ValidateId(id));
        }

        public WriteStreamResult WriteStream(int bytes)
        {
            if (bytes <= 0)
            {
                throw new ArgumentOutOfRangeException(nameof(bytes), "bytes must be positive");
            }
            _bufferedBytes = checked(_bufferedBytes + bytes);
            if (_bufferedBytes >= _highWaterMark)
            {
                _backpressureActive = true;
            }
            return new WriteStreamResult(_bufferedBytes, _backpressureActive);
        }

        public ConsumeStreamResult ConsumeStream(int bytes)
        {
            if (bytes <= 0)
            {
                throw new ArgumentOutOfRangeException(nameof(bytes), "bytes must be positive");
            }
            int drained = Math.Min(_bufferedBytes, bytes);
            _bufferedBytes -= drained;
            if (_bufferedBytes <= _lowWaterMark)
            {
                _backpressureActive = false;
            }
            return new ConsumeStreamResult(drained, _bufferedBytes, _backpressureActive);
        }

        public TickReport RunTick(int currentTick)
        {
            if (currentTick < 0)
            {
                throw new ArgumentOutOfRangeException(nameof(currentTick), "currentTick must be non-negative");
            }

            var executed = new List<ExecutedCallback>();
            int microtasksRun = 0;

            void DrainMicrotasks()
            {
                while (_microtasks.Count > 0 && microtasksRun < _maxMicrotasksPerTurn)
                {
                    executed.Add(new ExecutedCallback("microtask", _microtasks.Dequeue()));
                    microtasksRun += 1;
                }
            }

            var dueTimers = new List<TimerEntry>();
            var remainingTimers = new List<TimerEntry>();
            foreach (var timer in _timers)
            {
                if (timer.DueTick <= currentTick)
                {
                    dueTimers.Add(timer);
                }
                else
                {
                    remainingTimers.Add(timer);
                }
            }
            _timers = remainingTimers;
            dueTimers.Sort((a, b) =>
            {
                int cmp = a.DueTick.CompareTo(b.DueTick);
                return cmp != 0 ? cmp : a.Seq.CompareTo(b.Seq);
            });

            foreach (var timer in dueTimers)
            {
                executed.Add(new ExecutedCallback("timers", timer.Id));
            }
            DrainMicrotasks();

            while (_ioQueue.Count > 0)
            {
                executed.Add(new ExecutedCallback("io", _ioQueue.Dequeue()));
            }
            DrainMicrotasks();

            while (_checkQueue.Count > 0)
            {
                executed.Add(new ExecutedCallback("check", _checkQueue.Dequeue()));
            }
            DrainMicrotasks();

            while (_closeQueue.Count > 0)
            {
                executed.Add(new ExecutedCallback("close", _closeQueue.Dequeue()));
            }
            DrainMicrotasks();

            int pending = _microtasks.Count;
            return new TickReport(
                currentTick,
                executed.ToArray(),
                microtasksRun,
                pending > 0,
                pending,
                _backpressureActive
            );
        }
    }
}
