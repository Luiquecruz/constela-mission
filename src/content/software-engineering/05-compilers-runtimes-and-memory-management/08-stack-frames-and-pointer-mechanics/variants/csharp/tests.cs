using System;
using Dojo;

public static class CallStackMachineTests
{
    [Test("grows stack downward with aligned frame pointers and restores previous state on pop")]
    public static void GrowsDownwardAndRestoresOnPop()
    {
        var stack = new CallStackMachine(4096, 256, 16);
        var f1 = stack.PushFrame("main", 8, 1000);
        Assert.Equal(new StackFrame("main", 8, 1000, 32, 4096, 4080, 4064), f1);

        var f2 = stack.PushFrame("helper", 0, 1044);
        Assert.Equal(4080, f2.SavedFp);
        Assert.Equal(4048, f2.FramePointer);
        Assert.Equal(4048, f2.StackPointer);
        Assert.Equal(16, f2.FrameSizeBytes);

        Assert.Equal(f2, stack.PopFrame());
        Assert.Equal(4064, stack.Snapshot().StackPointer);
        Assert.Equal(4080, stack.Snapshot().FramePointer);

        Assert.Equal(f1, stack.PopFrame());
        Assert.Equal(4096, stack.Snapshot().StackPointer);
        Assert.Equal(4096, stack.Snapshot().FramePointer);
        Assert.Equal(0, stack.Snapshot().Depth);
    }

    // beginner mistake: forgetting to align frame size up to the stack alignment boundary
    [Test("rounds each frame up to stack alignment and tracks peak stack bytes")]
    public static void RoundsToAlignmentAndTracksPeak()
    {
        var stack = new CallStackMachine(8192, 512, 16);
        stack.PushFrame("small", 5, 200);
        stack.PushFrame("tiny", 1, 240);

        var mid = stack.Snapshot();
        Assert.Equal(64, mid.UsedBytes);
        Assert.Equal(64, mid.PeakUsedBytes);
        Assert.Equal(2, mid.PeakDepth);

        stack.PopFrame();
        var afterPop = stack.Snapshot();
        Assert.Equal(32, afterPop.UsedBytes);
        Assert.Equal(64, afterPop.PeakUsedBytes);
        Assert.Equal(2, afterPop.PeakDepth);
    }

    [Test("leaves stack state intact when a push exceeds the stack byte limit")]
    public static void LeavesStateIntactOnOverflow()
    {
        var stack = new CallStackMachine(1024, 64, 16);
        stack.PushFrame("outer", 16, 100);
        var before = stack.Snapshot();

        Assert.Throws<InvalidOperationException>(() => stack.PushFrame("tooDeep", 32, 140));
        var after = stack.Snapshot();
        Assert.Equal(before.StackPointer, after.StackPointer);
        Assert.Equal(before.FramePointer, after.FramePointer);
        Assert.Equal(before.Depth, after.Depth);
        Assert.Equal(before.UsedBytes, after.UsedBytes);
        Assert.SequenceEqual(before.Frames, after.Frames);
    }

    [Test("rejects invalid stack configurations, underflow pops, and invalid frame arguments")]
    public static void RejectsInvalidConfigsAndUnderflows()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new CallStackMachine(1000, 64, 12));
        Assert.Throws<ArgumentOutOfRangeException>(() => new CallStackMachine(32, 64, 16));

        var stack = new CallStackMachine(1024, 64, 16);
        Assert.Throws<InvalidOperationException>(() => stack.PopFrame());
        Assert.Throws<ArgumentException>(() => stack.PushFrame("   ", 0, 10));
        Assert.Throws<ArgumentOutOfRangeException>(() => stack.PushFrame("fn", -1, 10));
    }
}
