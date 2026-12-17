using System;
using System.Collections.Generic;

public sealed record TrafficNode(string Id, string Tag, int SizeBytes, IReadOnlyList<string> Refs);

public sealed record TrafficSnapshot(int Tick, IReadOnlyList<string> Roots, IReadOnlyList<TrafficNode> Nodes);

public sealed record LeakDetectorConfig(
    int MinGrowthTicks,
    long MinNetGrowthBytes,
    double MinRetainedSlopeBytesPerTick
);

public sealed record SuspectTagReport(
    string Tag,
    long InitialBytes,
    long FinalBytes,
    long NetGrowthBytes,
    int GrowthTicks,
    double SlopeBytesPerTick
);

public sealed record RetainerReport(
    string Id,
    string Tag,
    int FinalShallowBytes,
    long FinalRetainedBytes,
    long RetainedGrowthBytes
);

public sealed record LeakDetectionReport(
    bool LeakDetected,
    long NetHeapGrowthBytes,
    double HeapSlopeBytesPerTick,
    int ConsecutiveGrowthTicks,
    IReadOnlyList<SuspectTagReport> SuspectTags,
    IReadOnlyList<RetainerReport> TopRetainers
);

public static class LeakDetector
{
    public static LeakDetectionReport AnalyzeMemoryTraffic(
        IReadOnlyList<TrafficSnapshot> snapshots,
        LeakDetectorConfig config
    )
    {
        throw new NotImplementedException();
    }
}
