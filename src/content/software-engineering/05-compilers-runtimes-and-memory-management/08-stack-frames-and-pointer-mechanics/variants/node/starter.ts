export interface StackFrame {
  functionName: string;
  localsBytes: number;
  returnAddress: number;
  frameSizeBytes: number;
  savedFp: number;
  framePointer: number;
  stackPointer: number;
}

export interface StackSnapshot {
  stackPointer: number;
  framePointer: number;
  depth: number;
  usedBytes: number;
  peakUsedBytes: number;
  peakDepth: number;
  frames: StackFrame[];
}

export class CallStackMachine {
  constructor(_stackTopAddress: number, _maxBytes: number, _alignmentBytes = 16) {
    throw new Error('Not implemented');
  }

  pushFrame(_functionName: string, _localsBytes: number, _returnAddress: number): StackFrame {
    throw new Error('Not implemented');
  }

  popFrame(): StackFrame {
    throw new Error('Not implemented');
  }

  snapshot(): StackSnapshot {
    throw new Error('Not implemented');
  }
}
