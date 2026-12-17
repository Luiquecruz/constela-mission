Implement `CallStackMachine` in TypeScript to simulate downward-growing stack frames, pointer linkage, alignment padding, and overflow safety:

- **`constructor(stackTopAddress: number, maxBytes: number, alignmentBytes = 16)`**:
  - Validate integer `alignmentBytes` is a power of two between `8` and `64`, integer `maxBytes >= 16`, and safe integer `stackTopAddress >= maxBytes`.
  - Initialize `SP = stackTopAddress`, `FP = stackTopAddress`, `usedBytes = 0`, `peakUsedBytes = 0`, `peakDepth = 0`.
- **`pushFrame(functionName: string, localsBytes: number, returnAddress: number): StackFrame`**:
  - Validate non-empty trimmed `functionName`, integer `localsBytes >= 0`, integer `returnAddress >= 0`.
  - Compute `frameSizeBytes = Math.ceil((16 + localsBytes) / alignmentBytes) * alignmentBytes`.
  - If `usedBytes + frameSizeBytes > maxBytes`, throw an error **without mutating state**.
  - Set `savedFp = FP`, `framePointer = SP - 16`, `stackPointer = SP - frameSizeBytes`, update `FP = framePointer`, `SP = stackPointer`, `usedBytes += frameSizeBytes`, and refresh `peakUsedBytes` / `peakDepth`.
- **`popFrame(): StackFrame`**:
  - Throw on underflow (`depth === 0`), pop the top frame, restore `SP = frame.stackPointer + frame.frameSizeBytes` and `FP = frame.savedFp`, subtract `frame.frameSizeBytes` from `usedBytes`, and return the popped frame.
- **`snapshot(): StackSnapshot`**:
  - Return `{ stackPointer, framePointer, depth, usedBytes, peakUsedBytes, peakDepth, frames }`.
