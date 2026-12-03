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
  private readonly maxBytes: number;
  private readonly alignmentBytes: number;
  private sp: number;
  private fp: number;
  private usedBytes = 0;
  private peakUsedBytes = 0;
  private peakDepth = 0;
  private readonly frames: StackFrame[] = [];

  constructor(stackTopAddress: number, maxBytes: number, alignmentBytes = 16) {
    if (
      !Number.isSafeInteger(alignmentBytes) ||
      alignmentBytes < 8 ||
      alignmentBytes > 64 ||
      (alignmentBytes & (alignmentBytes - 1)) !== 0
    ) {
      throw new Error('alignmentBytes must be a power of two between 8 and 64');
    }
    if (!Number.isSafeInteger(maxBytes) || maxBytes < 16 || maxBytes > 100_000_000) {
      throw new Error('maxBytes must be an integer between 16 and 100,000,000');
    }
    if (!Number.isSafeInteger(stackTopAddress) || stackTopAddress < maxBytes) {
      throw new Error('stackTopAddress must be a safe integer >= maxBytes');
    }

    this.maxBytes = maxBytes;
    this.alignmentBytes = alignmentBytes;
    this.sp = stackTopAddress;
    this.fp = stackTopAddress;
  }

  pushFrame(functionName: string, localsBytes: number, returnAddress: number): StackFrame {
    if (typeof functionName !== 'string' || functionName.trim().length === 0) {
      throw new Error('functionName must be a non-empty string');
    }
    if (!Number.isSafeInteger(localsBytes) || localsBytes < 0 || localsBytes > this.maxBytes) {
      throw new Error('localsBytes must be a non-negative integer');
    }
    if (!Number.isSafeInteger(returnAddress) || returnAddress < 0) {
      throw new Error('returnAddress must be a non-negative integer');
    }

    const frameSizeBytes =
      Math.ceil((16 + localsBytes) / this.alignmentBytes) * this.alignmentBytes;
    if (this.usedBytes + frameSizeBytes > this.maxBytes) {
      throw new Error('Stack overflow: frame exceeds remaining stack capacity');
    }

    const frame: StackFrame = {
      functionName,
      localsBytes,
      returnAddress,
      frameSizeBytes,
      savedFp: this.fp,
      framePointer: this.sp - 16,
      stackPointer: this.sp - frameSizeBytes,
    };

    this.fp = frame.framePointer;
    this.sp = frame.stackPointer;
    this.usedBytes += frameSizeBytes;
    this.frames.push(frame);

    if (this.usedBytes > this.peakUsedBytes) {
      this.peakUsedBytes = this.usedBytes;
    }
    if (this.frames.length > this.peakDepth) {
      this.peakDepth = this.frames.length;
    }

    return { ...frame };
  }

  popFrame(): StackFrame {
    if (this.frames.length === 0) {
      throw new Error('Stack underflow: no active frames to pop');
    }
    const popped = this.frames.pop()!;
    this.sp = popped.stackPointer + popped.frameSizeBytes;
    this.fp = popped.savedFp;
    this.usedBytes -= popped.frameSizeBytes;
    return { ...popped };
  }

  snapshot(): StackSnapshot {
    return {
      stackPointer: this.sp,
      framePointer: this.fp,
      depth: this.frames.length,
      usedBytes: this.usedBytes,
      peakUsedBytes: this.peakUsedBytes,
      peakDepth: this.peakDepth,
      frames: this.frames.map((f) => ({ ...f })),
    };
  }
}
