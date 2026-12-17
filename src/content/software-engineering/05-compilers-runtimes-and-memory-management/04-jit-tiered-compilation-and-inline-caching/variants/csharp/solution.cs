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
    private static void CheckFinite(double val, bool strictlyPositive, string name)
    {
        if (!double.IsFinite(val))
        {
            throw new ArgumentOutOfRangeException(name, $"{name} must be finite");
        }
        if (strictlyPositive && val <= 0.0)
        {
            throw new ArgumentOutOfRangeException(name, $"{name} must be > 0");
        }
        if (!strictlyPositive && val < 0.0)
        {
            throw new ArgumentOutOfRangeException(name, $"{name} must be >= 0");
        }
    }

    public static JitSimulationResult SimulateJitAndIc(JitConfig config, IReadOnlyList<CallEvent> events)
    {
        if (config is null)
        {
            throw new ArgumentNullException(nameof(config));
        }
        if (events is null)
        {
            throw new ArgumentNullException(nameof(events));
        }
        if (config.BaselineThreshold < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "BaselineThreshold must be >= 1");
        }
        if (config.OptimizeThreshold <= config.BaselineThreshold)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "OptimizeThreshold must be > BaselineThreshold");
        }
        if (config.MaxPolymorphicShapes < 1 || config.MaxPolymorphicShapes > 8)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "MaxPolymorphicShapes must be 1..8");
        }

        CheckFinite(config.InterpreterCostNs, true, nameof(config.InterpreterCostNs));
        CheckFinite(config.BaselineCostNs, true, nameof(config.BaselineCostNs));
        CheckFinite(config.OptimizedCostNs, true, nameof(config.OptimizedCostNs));
        CheckFinite(config.IcHitPenaltyNs, false, nameof(config.IcHitPenaltyNs));
        CheckFinite(config.PolyPenaltyNs, false, nameof(config.PolyPenaltyNs));
        CheckFinite(config.MegaPenaltyNs, false, nameof(config.MegaPenaltyNs));
        CheckFinite(config.DeoptPenaltyNs, false, nameof(config.DeoptPenaltyNs));

        string tier = "interpreter";
        string icState = "uninitialized";
        var shapes = new HashSet<string>(StringComparer.Ordinal);
        int hotness = 0;
        bool? speculatedNumeric = null;
        int baselineCompiles = 0;
        int optimizedCompiles = 0;
        int deoptCount = 0;
        double totalCostNs = 0.0;

        for (int i = 0; i < events.Count; i++)
        {
            var ev = events[i] ?? throw new ArgumentException("Event cannot be null");
            if (string.IsNullOrWhiteSpace(ev.Shape))
            {
                throw new ArgumentException("Shape must be non-empty");
            }

            double icCost;
            if (icState == "megamorphic")
            {
                shapes.Add(ev.Shape);
                icCost = config.MegaPenaltyNs;
            }
            else if (shapes.Contains(ev.Shape))
            {
                icCost = icState == "monomorphic" ? config.IcHitPenaltyNs : config.PolyPenaltyNs;
            }
            else
            {
                shapes.Add(ev.Shape);
                icCost = config.MegaPenaltyNs;
                if (shapes.Count == 1)
                {
                    icState = "monomorphic";
                }
                else if (shapes.Count <= config.MaxPolymorphicShapes)
                {
                    icState = "polymorphic";
                }
                else
                {
                    icState = "megamorphic";
                }
            }

            double tierCost;
            if (tier == "optimized" && ev.IsNumericType != speculatedNumeric)
            {
                deoptCount++;
                tier = "interpreter";
                hotness = 0;
                speculatedNumeric = null;
                tierCost = config.DeoptPenaltyNs + config.InterpreterCostNs;
            }
            else
            {
                tierCost = tier == "interpreter"
                    ? config.InterpreterCostNs
                    : tier == "baseline"
                        ? config.BaselineCostNs
                        : config.OptimizedCostNs;

                hotness++;
                if (tier == "interpreter" && hotness >= config.BaselineThreshold)
                {
                    tier = "baseline";
                    baselineCompiles++;
                }
                else if (tier == "baseline" && hotness >= config.OptimizeThreshold)
                {
                    tier = "optimized";
                    optimizedCompiles++;
                    speculatedNumeric = ev.IsNumericType;
                }
            }

            totalCostNs += tierCost + icCost;
        }

        return new JitSimulationResult(
            tier,
            icState,
            shapes.Count,
            events.Count,
            baselineCompiles,
            optimizedCompiles,
            deoptCount,
            totalCostNs
        );
    }
}
