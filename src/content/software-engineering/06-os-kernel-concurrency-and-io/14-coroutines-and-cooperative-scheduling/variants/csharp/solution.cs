using System;
using System.Collections.Generic;

namespace Dojo
{
    public sealed record CoroutineOp(string Type, int Steps = 0, int WaitTicks = 0);

    public sealed record SchedulerConfig(int HogWarningSteps);

    public sealed record SimulationSummary(
        int TicksElapsed,
        int TotalComputeSteps,
        int YieldCount,
        int IoSuspensions,
        string[] CompletedOrder,
        string[] HoggingTasks,
        int MaxContinuousComputeSteps
    );

    public sealed class CooperativeScheduler
    {
        private sealed class TaskState
        {
            public string TaskId { get; }
            public CoroutineOp[] Ops { get; }
            public int OpIndex { get; set; }
            public int ReadyAtTick { get; set; }
            public int IoSeq { get; set; }

            public TaskState(string taskId, CoroutineOp[] ops)
            {
                TaskId = taskId;
                Ops = ops;
            }
        }

        private readonly int _hogWarningSteps;
        private readonly HashSet<string> _knownIds = new(StringComparer.Ordinal);
        private readonly Queue<TaskState> _runnable = new();
        private List<TaskState> _ioWaiting = new();
        private int _totalTasks;
        private int _completedCount;
        private int _nextIoSeq;

        public CooperativeScheduler(SchedulerConfig config)
        {
            if (config == null)
            {
                throw new ArgumentNullException(nameof(config));
            }
            if (config.HogWarningSteps <= 0)
            {
                throw new ArgumentOutOfRangeException(nameof(config), "HogWarningSteps must be positive");
            }
            _hogWarningSteps = config.HogWarningSteps;
        }

        public void Spawn(string taskId, CoroutineOp[] ops)
        {
            if (string.IsNullOrWhiteSpace(taskId))
            {
                throw new ArgumentException("taskId must be a non-empty string", nameof(taskId));
            }
            if (_knownIds.Contains(taskId))
            {
                throw new InvalidOperationException($"duplicate taskId: {taskId}");
            }
            if (ops == null || ops.Length == 0)
            {
                throw new ArgumentException("ops must be a non-empty array", nameof(ops));
            }

            var cloned = new CoroutineOp[ops.Length];
            for (int i = 0; i < ops.Length; i++)
            {
                var op = ops[i] ?? throw new ArgumentException("operation cannot be null", nameof(ops));
                if (string.Equals(op.Type, "COMPUTE", StringComparison.Ordinal))
                {
                    if (op.Steps <= 0)
                    {
                        throw new ArgumentOutOfRangeException(nameof(ops), "COMPUTE steps must be positive");
                    }
                    cloned[i] = new CoroutineOp("COMPUTE", Steps: op.Steps);
                }
                else if (string.Equals(op.Type, "AWAIT_IO", StringComparison.Ordinal))
                {
                    if (op.WaitTicks <= 0)
                    {
                        throw new ArgumentOutOfRangeException(nameof(ops), "AWAIT_IO waitTicks must be positive");
                    }
                    cloned[i] = new CoroutineOp("AWAIT_IO", WaitTicks: op.WaitTicks);
                }
                else if (string.Equals(op.Type, "YIELD", StringComparison.Ordinal))
                {
                    cloned[i] = new CoroutineOp("YIELD");
                }
                else
                {
                    throw new ArgumentException($"unsupported op type: {op.Type}", nameof(ops));
                }
            }

            _knownIds.Add(taskId);
            _totalTasks += 1;
            _runnable.Enqueue(new TaskState(taskId, cloned));
        }

        public SimulationSummary RunUntilComplete(int maxTicks = 1000)
        {
            if (maxTicks <= 0)
            {
                throw new ArgumentOutOfRangeException(nameof(maxTicks), "maxTicks must be positive");
            }

            int ticksElapsed = 0;
            int totalComputeSteps = 0;
            int yieldCount = 0;
            int ioSuspensions = 0;
            int maxContinuousCompute = 0;
            var completedOrder = new List<string>();
            var hoggingTasks = new List<string>();
            var hoggedSet = new HashSet<string>(StringComparer.Ordinal);

            while (_completedCount < _totalTasks)
            {
                if (ticksElapsed >= maxTicks)
                {
                    throw new InvalidOperationException($"maxTicks ({maxTicks}) exceeded before all coroutines finished");
                }

                if (_ioWaiting.Count > 0)
                {
                    var woken = new List<TaskState>();
                    var stillWaiting = new List<TaskState>();
                    foreach (var t in _ioWaiting)
                    {
                        if (t.ReadyAtTick <= ticksElapsed)
                        {
                            woken.Add(t);
                        }
                        else
                        {
                            stillWaiting.Add(t);
                        }
                    }
                    _ioWaiting = stillWaiting;
                    woken.Sort((a, b) =>
                    {
                        int cmp = a.ReadyAtTick.CompareTo(b.ReadyAtTick);
                        return cmp != 0 ? cmp : a.IoSeq.CompareTo(b.IoSeq);
                    });

                    foreach (var t in woken)
                    {
                        if (t.OpIndex >= t.Ops.Length)
                        {
                            _completedCount += 1;
                            completedOrder.Add(t.TaskId);
                        }
                        else
                        {
                            _runnable.Enqueue(t);
                        }
                    }
                }

                while (_runnable.Count > 0)
                {
                    var task = _runnable.Dequeue();
                    int continuous = 0;
                    bool suspendedOrYielded = false;

                    while (task.OpIndex < task.Ops.Length)
                    {
                        var op = task.Ops[task.OpIndex];
                        if (string.Equals(op.Type, "COMPUTE", StringComparison.Ordinal))
                        {
                            totalComputeSteps += op.Steps;
                            continuous += op.Steps;
                            if (continuous > maxContinuousCompute)
                            {
                                maxContinuousCompute = continuous;
                            }
                            if (continuous > _hogWarningSteps && hoggedSet.Add(task.TaskId))
                            {
                                hoggingTasks.Add(task.TaskId);
                            }
                            task.OpIndex += 1;
                        }
                        else if (string.Equals(op.Type, "YIELD", StringComparison.Ordinal))
                        {
                            yieldCount += 1;
                            task.OpIndex += 1;
                            suspendedOrYielded = true;
                            if (task.OpIndex < task.Ops.Length)
                            {
                                _runnable.Enqueue(task);
                            }
                            else
                            {
                                _completedCount += 1;
                                completedOrder.Add(task.TaskId);
                            }
                            break;
                        }
                        else
                        {
                            ioSuspensions += 1;
                            task.OpIndex += 1;
                            task.ReadyAtTick = ticksElapsed + op.WaitTicks;
                            task.IoSeq = _nextIoSeq++;
                            _ioWaiting.Add(task);
                            suspendedOrYielded = true;
                            break;
                        }
                    }

                    if (!suspendedOrYielded && task.OpIndex >= task.Ops.Length)
                    {
                        _completedCount += 1;
                        completedOrder.Add(task.TaskId);
                    }
                }

                ticksElapsed += 1;
            }

            return new SimulationSummary(
                ticksElapsed,
                totalComputeSteps,
                yieldCount,
                ioSuspensions,
                completedOrder.ToArray(),
                hoggingTasks.ToArray(),
                maxContinuousCompute
            );
        }
    }
}
