using System;
using System.Collections.Generic;

public sealed record JitConfig(
    int BaselineThreshold,
    int OptimizeThreshold,
    int MaxPolymorphicShapes,
    double InterpreterCostNs,
    double BaselineCostNs,
    double OptimizedCostNs,
    double IcHitPenaltyNs,
    double PolyPenaltyNs,
    double MegaPenaltyNs,
    double DeoptPenaltyNs
);

public sealed record CallEvent(string Shape, bool IsNumericType);

public sealed record JitSimulationResult(
    string FinalTier,
    string IcState,
    int UniqueShapeCount,
    int TotalCalls,
    int BaselineCompiles,
    int OptimizedCompiles,
    int DeoptCount,
    double TotalCostNs
);

public static class JitProfiler
{
    public static JitSimulationResult SimulateJitAndIc(JitConfig config, IReadOnlyList<CallEvent> events)
    {
        throw new NotImplementedException();
    }
}
