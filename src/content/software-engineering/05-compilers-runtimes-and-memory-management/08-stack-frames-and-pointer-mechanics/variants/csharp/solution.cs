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
    private readonly int _maxBytes;
    private readonly int _alignmentBytes;
    private long _sp;
    private long _fp;
    private int _usedBytes;
    private int _peakUsedBytes;
    private int _peakDepth;
    private readonly List<StackFrame> _frames = new();

    public CallStackMachine(long stackTopAddress, int maxBytes, int alignmentBytes = 16)
    {
        if (alignmentBytes < 8 || alignmentBytes > 64 || (alignmentBytes & (alignmentBytes - 1)) != 0)
        {
            throw new ArgumentOutOfRangeException(nameof(alignmentBytes), "Alignment must be a power of two between 8 and 64");
        }
        if (maxBytes < 16 || maxBytes > 100_000_000)
        {
            throw new ArgumentOutOfRangeException(nameof(maxBytes), "maxBytes must be between 16 and 100,000,000");
        }
        if (stackTopAddress < maxBytes)
        {
            throw new ArgumentOutOfRangeException(nameof(stackTopAddress), "stackTopAddress must be >= maxBytes");
        }

        _maxBytes = maxBytes;
        _alignmentBytes = alignmentBytes;
        _sp = stackTopAddress;
        _fp = stackTopAddress;
    }

    public StackFrame PushFrame(string functionName, int localsBytes, long returnAddress)
    {
        if (string.IsNullOrWhiteSpace(functionName))
        {
            throw new ArgumentException("functionName must be non-empty", nameof(functionName));
        }
        if (localsBytes < 0 || localsBytes > _maxBytes)
        {
            throw new ArgumentOutOfRangeException(nameof(localsBytes), "localsBytes out of bounds");
        }
        if (returnAddress < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(returnAddress), "returnAddress must be non-negative");
        }

        int frameSizeBytes = ((16 + localsBytes + _alignmentBytes - 1) / _alignmentBytes) * _alignmentBytes;
        if (_usedBytes + frameSizeBytes > _maxBytes)
        {
            throw new InvalidOperationException("Stack overflow: frame exceeds remaining stack capacity");
        }

        var frame = new StackFrame(
            functionName,
            localsBytes,
            returnAddress,
            frameSizeBytes,
            _fp,
            _sp - 16,
            _sp - frameSizeBytes
        );

        _fp = frame.FramePointer;
        _sp = frame.StackPointer;
        _usedBytes += frameSizeBytes;
        _frames.Add(frame);

        if (_usedBytes > _peakUsedBytes)
        {
            _peakUsedBytes = _usedBytes;
        }
        if (_frames.Count > _peakDepth)
        {
            _peakDepth = _frames.Count;
        }

        return frame;
    }

    public StackFrame PopFrame()
    {
        if (_frames.Count == 0)
        {
            throw new InvalidOperationException("Stack underflow: no active frames to pop");
        }

        int lastIdx = _frames.Count - 1;
        var popped = _frames[lastIdx];
        _frames.RemoveAt(lastIdx);

        _sp = popped.StackPointer + popped.FrameSizeBytes;
        _fp = popped.SavedFp;
        _usedBytes -= popped.FrameSizeBytes;
        return popped;
    }

    public StackSnapshot Snapshot()
    {
        return new StackSnapshot(
            _sp,
            _fp,
            _frames.Count,
            _usedBytes,
            _peakUsedBytes,
            _peakDepth,
            _frames.ToArray()
        );
    }
}
