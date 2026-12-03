using System;
using System.Collections.Generic;

public sealed record SnapshotNodeInput(string Id, int SizeBytes, IReadOnlyList<string> Refs);

public sealed record HeapSnapshot(IReadOnlyList<string> Roots, IReadOnlyList<SnapshotNodeInput> Nodes);

public sealed record DominatorNodeReport(
    string Id,
    int ShallowBytes,
    long RetainedBytes,
    string? ImmediateDominator
);

public sealed record HeapAnalysisResult(
    int ReachableCount,
    long TotalReachableBytes,
    IReadOnlyList<DominatorNodeReport> Nodes
);

public static class HeapProfiler
{
    public static HeapAnalysisResult AnalyzeHeapSnapshot(HeapSnapshot snapshot)
    {
        throw new NotImplementedException();
    }
}
