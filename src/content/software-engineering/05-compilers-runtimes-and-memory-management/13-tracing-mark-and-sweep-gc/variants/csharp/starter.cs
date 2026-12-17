using System;
using System.Collections.Generic;

public sealed record CollectResult(
    int MarkedCount,
    int SweptCount,
    int ReclaimedBytes,
    int LiveBytes,
    IReadOnlyList<string> ReclaimedIds
);

public sealed class MarkSweepCollector
{
    public void Allocate(string id, int sizeBytes)
    {
        throw new NotImplementedException();
    }

    public void AddRoot(string id)
    {
        throw new NotImplementedException();
    }

    public void RemoveRoot(string id)
    {
        throw new NotImplementedException();
    }

    public void AddReference(string fromId, string toId)
    {
        throw new NotImplementedException();
    }

    public void RemoveReference(string fromId, string toId)
    {
        throw new NotImplementedException();
    }

    public CollectResult Collect()
    {
        throw new NotImplementedException();
    }

    public IReadOnlyList<string> LiveIds()
    {
        throw new NotImplementedException();
    }
}
