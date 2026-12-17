export type LoopPhase = 'timers' | 'io' | 'check' | 'close' | 'microtask';

export interface EventLoopConfig {
  maxMicrotasksPerTurn: number;
  highWaterMark: number;
  lowWaterMark: number;
}

export interface ExecutedCallback {
  phase: LoopPhase;
  id: string;
}

export interface WriteStreamResult {
  bufferedBytes: number;
  applyBackpressure: boolean;
}

export interface ConsumeStreamResult {
  drainedBytes: number;
  bufferedBytes: number;
  applyBackpressure: boolean;
}

export interface TickReport {
  tick: number;
  executed: ExecutedCallback[];
  microtasksRun: number;
  microtaskBudgetHit: boolean;
  pendingMicrotasks: number;
  backpressureActive: boolean;
}

export class EventLoopEngine {
  constructor(config: EventLoopConfig) {
    throw new Error('TODO: implement EventLoopEngine');
  }

  scheduleTimer(id: string, dueTick: number): void {
    throw new Error('TODO: implement scheduleTimer');
  }

  enqueueIo(id: string): void {
    throw new Error('TODO: implement enqueueIo');
  }

  enqueueCheck(id: string): void {
    throw new Error('TODO: implement enqueueCheck');
  }

  enqueueClose(id: string): void {
    throw new Error('TODO: implement enqueueClose');
  }

  enqueueMicrotask(id: string): void {
    throw new Error('TODO: implement enqueueMicrotask');
  }

  writeStream(bytes: number): WriteStreamResult {
    throw new Error('TODO: implement writeStream');
  }

  consumeStream(bytes: number): ConsumeStreamResult {
    throw new Error('TODO: implement consumeStream');
  }

  runTick(currentTick: number): TickReport {
    throw new Error('TODO: implement runTick');
  }
}
