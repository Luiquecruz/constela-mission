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

interface TimerEntry {
  id: string;
  dueTick: number;
  seq: number;
}

function assertNonNegativeInt(val: number, name: string): void {
  if (!Number.isInteger(val) || val < 0) {
    throw new Error(`${name} must be a non-negative integer`);
  }
}

function assertPositiveInt(val: number, name: string): void {
  if (!Number.isInteger(val) || val <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
}

function assertId(id: string): string {
  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new Error('callback id must be a non-empty string');
  }
  return id;
}

export class EventLoopEngine {
  private readonly maxMicrotasksPerTurn: number;
  private readonly highWaterMark: number;
  private readonly lowWaterMark: number;

  private timerSeq = 0;
  private timers: TimerEntry[] = [];
  private ioQueue: string[] = [];
  private checkQueue: string[] = [];
  private closeQueue: string[] = [];
  private microtasks: string[] = [];

  private bufferedBytes = 0;
  private backpressureActive = false;

  constructor(config: EventLoopConfig) {
    if (!config || typeof config !== 'object') {
      throw new Error('config is required');
    }
    assertPositiveInt(config.maxMicrotasksPerTurn, 'maxMicrotasksPerTurn');
    assertPositiveInt(config.highWaterMark, 'highWaterMark');
    assertNonNegativeInt(config.lowWaterMark, 'lowWaterMark');
    if (config.lowWaterMark >= config.highWaterMark) {
      throw new Error('lowWaterMark must be strictly less than highWaterMark');
    }

    this.maxMicrotasksPerTurn = config.maxMicrotasksPerTurn;
    this.highWaterMark = config.highWaterMark;
    this.lowWaterMark = config.lowWaterMark;
  }

  scheduleTimer(id: string, dueTick: number): void {
    assertId(id);
    assertNonNegativeInt(dueTick, 'dueTick');
    this.timers.push({ id, dueTick, seq: this.timerSeq++ });
  }

  enqueueIo(id: string): void {
    assertId(id);
    this.ioQueue.push(id);
  }

  enqueueCheck(id: string): void {
    assertId(id);
    this.checkQueue.push(id);
  }

  enqueueClose(id: string): void {
    assertId(id);
    this.closeQueue.push(id);
  }

  enqueueMicrotask(id: string): void {
    assertId(id);
    this.microtasks.push(id);
  }

  writeStream(bytes: number): WriteStreamResult {
    assertPositiveInt(bytes, 'bytes');
    this.bufferedBytes += bytes;
    if (this.bufferedBytes >= this.highWaterMark) {
      this.backpressureActive = true;
    }
    return {
      bufferedBytes: this.bufferedBytes,
      applyBackpressure: this.backpressureActive,
    };
  }

  consumeStream(bytes: number): ConsumeStreamResult {
    assertPositiveInt(bytes, 'bytes');
    const drainedBytes = Math.min(this.bufferedBytes, bytes);
    this.bufferedBytes -= drainedBytes;
    if (this.bufferedBytes <= this.lowWaterMark) {
      this.backpressureActive = false;
    }
    return {
      drainedBytes,
      bufferedBytes: this.bufferedBytes,
      applyBackpressure: this.backpressureActive,
    };
  }

  runTick(currentTick: number): TickReport {
    assertNonNegativeInt(currentTick, 'currentTick');

    const executed: ExecutedCallback[] = [];
    let microtasksRun = 0;

    const drainMicrotaskCheckpoint = (): void => {
      while (this.microtasks.length > 0 && microtasksRun < this.maxMicrotasksPerTurn) {
        const nextMicro = this.microtasks.shift()!;
        executed.push({ phase: 'microtask', id: nextMicro });
        microtasksRun += 1;
      }
    };

    const dueTimers: TimerEntry[] = [];
    const remainingTimers: TimerEntry[] = [];
    for (const timer of this.timers) {
      if (timer.dueTick <= currentTick) {
        dueTimers.push(timer);
      } else {
        remainingTimers.push(timer);
      }
    }
    this.timers = remainingTimers;
    dueTimers.sort((a, b) => (a.dueTick !== b.dueTick ? a.dueTick - b.dueTick : a.seq - b.seq));

    for (const timer of dueTimers) {
      executed.push({ phase: 'timers', id: timer.id });
    }
    drainMicrotaskCheckpoint();

    const ioBatch = this.ioQueue;
    this.ioQueue = [];
    for (const id of ioBatch) {
      executed.push({ phase: 'io', id });
    }
    drainMicrotaskCheckpoint();

    const checkBatch = this.checkQueue;
    this.checkQueue = [];
    for (const id of checkBatch) {
      executed.push({ phase: 'check', id });
    }
    drainMicrotaskCheckpoint();

    const closeBatch = this.closeQueue;
    this.closeQueue = [];
    for (const id of closeBatch) {
      executed.push({ phase: 'close', id });
    }
    drainMicrotaskCheckpoint();

    const pendingMicrotasks = this.microtasks.length;
    return {
      tick: currentTick,
      executed,
      microtasksRun,
      microtaskBudgetHit: pendingMicrotasks > 0,
      pendingMicrotasks,
      backpressureActive: this.backpressureActive,
    };
  }
}
