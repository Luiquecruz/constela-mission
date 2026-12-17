using System;
using System.Collections.Generic;

public sealed record RefCountStats(
    int LiveCount,
    int ReclaimedCount,
    int LiveBytes,
    IReadOnlyList<string> LeakedCycleIds,
    int LeakedBytes
);

public sealed class RefCountHeap
{
    public void Allocate(string id, int sizeBytes)
    {
        throw new NotImplementedException();
    }

    public void AddEdge(string fromId, string toId)
    {
        throw new NotImplementedException();
    }

    public int RemoveEdge(string fromId, string toId)
    {
        throw new NotImplementedException();
    }

    public int ReleaseRoot(string id)
    {
        throw new NotImplementedException();
    }

    public IReadOnlyList<string> DetectLeakedCycles()
    {
        throw new NotImplementedException();
    }

    public RefCountStats Stats()
    {
        throw new NotImplementedException();
    }
}
