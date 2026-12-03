using System;
using System.Collections.Generic;

public sealed record StackFrame(
    string FunctionName,
    int LocalsBytes,
    long ReturnAddress,
    int FrameSizeBytes,
    long SavedFp,
    long FramePointer,
    long StackPointer
);

public sealed record StackSnapshot(
    long StackPointer,
    long FramePointer,
    int Depth,
    int UsedBytes,
    int PeakUsedBytes,
    int PeakDepth,
    IReadOnlyList<StackFrame> Frames
);

public sealed class CallStackMachine
{
    public CallStackMachine(long stackTopAddress, int maxBytes, int alignmentBytes = 16)
    {
        throw new NotImplementedException();
    }

    public StackFrame PushFrame(string functionName, int localsBytes, long returnAddress)
    {
        throw new NotImplementedException();
    }

    public StackFrame PopFrame()
    {
        throw new NotImplementedException();
    }

    public StackSnapshot Snapshot()
    {
        throw new NotImplementedException();
    }
}
