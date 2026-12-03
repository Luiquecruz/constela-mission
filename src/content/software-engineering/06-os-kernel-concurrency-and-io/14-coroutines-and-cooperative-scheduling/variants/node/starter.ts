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

export class CooperativeScheduler {
  constructor(config: SchedulerConfig) {
    throw new Error('TODO: implement CooperativeScheduler');
  }

  spawn(taskId: string, ops: CoroutineOp[]): void {
    throw new Error('TODO: implement spawn');
  }

  runUntilComplete(maxTicks = 1000): SimulationSummary {
    throw new Error('TODO: implement runUntilComplete');
  }
}
