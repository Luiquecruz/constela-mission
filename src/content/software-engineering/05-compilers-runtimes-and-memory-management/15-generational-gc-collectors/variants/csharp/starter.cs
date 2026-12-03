using System;
using System.Collections.Generic;

public sealed record GenerationalGcConfig(int EdenCapacityBytes, int PromotionAge);

public sealed record MinorCollectResult(
    int ReclaimedCount,
    int ReclaimedBytes,
    int PromotedCount,
    IReadOnlyList<string> PromotedIds,
    int RememberedRootsScanned
);

public sealed record MajorCollectResult(
    int ReclaimedCount,
    int ReclaimedBytes,
    int LiveCount,
    int LiveBytes
);

public sealed record GenerationalStats(
    int Gen0Count,
    int Gen1Count,
    int Gen2Count,
    int RememberedSetSize,
    int MinorCollections,
    int MajorCollections,
    int TotalPromotions
);

public sealed class GenerationalGc
{
    public GenerationalGc(GenerationalGcConfig config)
    {
        throw new NotImplementedException();
    }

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

    public MinorCollectResult MinorCollect()
    {
        throw new NotImplementedException();
    }

    public MajorCollectResult MajorCollect()
    {
        throw new NotImplementedException();
    }

    public GenerationalStats Stats()
    {
        throw new NotImplementedException();
    }
}
