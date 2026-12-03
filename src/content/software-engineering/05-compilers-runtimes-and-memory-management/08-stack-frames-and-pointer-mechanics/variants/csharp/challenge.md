Implement `CallStackMachine` in C# to simulate downward-growing activation frames, alignment padding, saved frame pointer chains, and overflow protection:

- **Records**:
  - `StackFrame(string FunctionName, int LocalsBytes, long ReturnAddress, int FrameSizeBytes, long SavedFp, long FramePointer, long StackPointer)`
  - `StackSnapshot(long StackPointer, long FramePointer, int Depth, int UsedBytes, int PeakUsedBytes, int PeakDepth, IReadOnlyList<StackFrame> Frames)`
- **`CallStackMachine(long stackTopAddress, int maxBytes, int alignmentBytes = 16)`**:
  - Validate power-of-two `alignmentBytes` (`8..64`), `16 <= maxBytes <= 100_000_000`, `stackTopAddress >= maxBytes`.
- **`StackFrame PushFrame(string functionName, int localsBytes, long returnAddress)`**:
  - Validate non-whitespace `functionName`, `0 <= localsBytes <= maxBytes`, `returnAddress >= 0`.
  - Round `16 + localsBytes` up to `alignmentBytes`; throw `InvalidOperationException` without mutating state if `UsedBytes + frameSizeBytes > maxBytes`.
  - Set `SavedFp = FP`, `FramePointer = SP - 16`, `StackPointer = SP - frameSizeBytes`, push frame, update `PeakUsedBytes`/`PeakDepth`.
- **`StackFrame PopFrame()`**: throw `InvalidOperationException` on empty stack; pop and restore `SP` and `FP`.
- **`StackSnapshot Snapshot()`**: return cloned snapshot telemetry.
