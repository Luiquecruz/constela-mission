export type CoroutineOp =
  | { type: 'COMPUTE'; steps: number }
  | { type: 'YIELD' }
  | { type: 'AWAIT_IO'; waitTicks: number };

export interface SchedulerConfig {
  hogWarningSteps: number;
}

export interface SimulationSummary {
  ticksElapsed: number;
  totalComputeSteps: number;
  yieldCount: number;
  ioSuspensions: number;
  completedOrder: string[];
  hoggingTasks: string[];
  maxContinuousComputeSteps: number;
}

interface TaskState {
  taskId: string;
  ops: CoroutineOp[];
  opIndex: number;
  readyAtTick: number;
  ioSeq: number;
}

function assertPositiveInt(val: number, name: string): void {
  if (!Number.isInteger(val) || val <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
}

export class CooperativeScheduler {
  private readonly hogWarningSteps: number;
  private readonly knownTaskIds = new Set<string>();
  private readonly runnable: TaskState[] = [];
  private ioWaiting: TaskState[] = [];
  private completedCount = 0;
  private totalTasks = 0;
  private nextIoSeq = 0;

  constructor(config: SchedulerConfig) {
    if (!config || typeof config !== 'object') {
      throw new Error('config is required');
    }
    assertPositiveInt(config.hogWarningSteps, 'hogWarningSteps');
    this.hogWarningSteps = config.hogWarningSteps;
  }

  spawn(taskId: string, ops: CoroutineOp[]): void {
    if (typeof taskId !== 'string' || taskId.trim().length === 0) {
      throw new Error('taskId must be a non-empty string');
    }
    if (this.knownTaskIds.has(taskId)) {
      throw new Error(`duplicate taskId: ${taskId}`);
    }
    if (!Array.isArray(ops) || ops.length === 0) {
      throw new Error('ops must be a non-empty array');
    }

    const clonedOps: CoroutineOp[] = ops.map((op) => {
      if (!op || typeof op !== 'object') {
        throw new Error('operation must be an object');
      }
      if (op.type === 'COMPUTE') {
        assertPositiveInt(op.steps, 'COMPUTE.steps');
        return { type: 'COMPUTE', steps: op.steps };
      }
      if (op.type === 'AWAIT_IO') {
        assertPositiveInt(op.waitTicks, 'AWAIT_IO.waitTicks');
        return { type: 'AWAIT_IO', waitTicks: op.waitTicks };
      }
      if (op.type === 'YIELD') {
        return { type: 'YIELD' };
      }
      throw new Error(`unsupported op type: ${String((op as { type?: unknown }).type)}`);
    });

    this.knownTaskIds.add(taskId);
    this.totalTasks += 1;
    this.runnable.push({
      taskId,
      ops: clonedOps,
      opIndex: 0,
      readyAtTick: 0,
      ioSeq: 0,
    });
  }

  runUntilComplete(maxTicks = 1000): SimulationSummary {
    assertPositiveInt(maxTicks, 'maxTicks');

    let ticksElapsed = 0;
    let totalComputeSteps = 0;
    let yieldCount = 0;
    let ioSuspensions = 0;
    let maxContinuousComputeSteps = 0;
    const completedOrder: string[] = [];
    const hoggingTasks: string[] = [];
    const hoggedSet = new Set<string>();

    while (this.completedCount < this.totalTasks) {
      if (ticksElapsed >= maxTicks) {
        throw new Error(`maxTicks (${maxTicks}) exceeded before all coroutines finished`);
      }

      if (this.ioWaiting.length > 0) {
        const woken: TaskState[] = [];
        const stillWaiting: TaskState[] = [];
        for (const t of this.ioWaiting) {
          if (t.readyAtTick <= ticksElapsed) {
            woken.push(t);
          } else {
            stillWaiting.push(t);
          }
        }
        this.ioWaiting = stillWaiting;
        woken.sort((a, b) =>
          a.readyAtTick !== b.readyAtTick ? a.readyAtTick - b.readyAtTick : a.ioSeq - b.ioSeq,
        );
        for (const t of woken) {
          if (t.opIndex >= t.ops.length) {
            this.completedCount += 1;
            completedOrder.push(t.taskId);
          } else {
            this.runnable.push(t);
          }
        }
      }

      while (this.runnable.length > 0) {
        const task = this.runnable.shift()!;
        let continuousCompute = 0;
        let suspendedOrYielded = false;

        while (task.opIndex < task.ops.length) {
          const op = task.ops[task.opIndex];
          if (op.type === 'COMPUTE') {
            totalComputeSteps += op.steps;
            continuousCompute += op.steps;
            if (continuousCompute > maxContinuousComputeSteps) {
              maxContinuousComputeSteps = continuousCompute;
            }
            if (continuousCompute > this.hogWarningSteps && !hoggedSet.has(task.taskId)) {
              hoggedSet.add(task.taskId);
              hoggingTasks.push(task.taskId);
            }
            task.opIndex += 1;
          } else if (op.type === 'YIELD') {
            yieldCount += 1;
            task.opIndex += 1;
            suspendedOrYielded = true;
            if (task.opIndex < task.ops.length) {
              this.runnable.push(task);
            } else {
              this.completedCount += 1;
              completedOrder.push(task.taskId);
            }
            break;
          } else {
            ioSuspensions += 1;
            task.opIndex += 1;
            task.readyAtTick = ticksElapsed + op.waitTicks;
            task.ioSeq = this.nextIoSeq++;
            this.ioWaiting.push(task);
            suspendedOrYielded = true;
            break;
          }
        }

        if (!suspendedOrYielded && task.opIndex >= task.ops.length) {
          this.completedCount += 1;
          completedOrder.push(task.taskId);
        }
      }

      ticksElapsed += 1;
    }

    return {
      ticksElapsed,
      totalComputeSteps,
      yieldCount,
      ioSuspensions,
      completedOrder,
      hoggingTasks,
      maxContinuousComputeSteps,
    };
  }
}
