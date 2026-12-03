#nullable enable

public record CoreOp(int Core, string Op);
public record MesiReport(IReadOnlyList<string> States, int Invalidations, int Writebacks, int BusTransactions);

public static class MesiSimulator
{
    public static MesiReport Simulate(int coreCount, IReadOnlyList<CoreOp> ops)
    {
        if (coreCount < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(coreCount), "Core count must be at least 1.");
        }
        ArgumentNullException.ThrowIfNull(ops);

        string[] states = Enumerable.Repeat("I", coreCount).ToArray();
        int invalidations = 0;
        int writebacks = 0;
        int busTransactions = 0;

        foreach (CoreOp step in ops)
        {
            ArgumentNullException.ThrowIfNull(step);
            if (step.Core < 0 || step.Core >= coreCount)
            {
                throw new ArgumentOutOfRangeException(nameof(ops), "Core index out of range.");
            }
            if (step.Op is not ("read" or "write"))
            {
                throw new ArgumentException("Op must be \"read\" or \"write\".", nameof(ops));
            }

            string current = states[step.Core];
            if (step.Op == "read")
            {
                if (current != "I")
                {
                    continue;
                }
                busTransactions++;
                bool hasPeer = false;
                for (int o = 0; o < coreCount; o++)
                {
                    if (o == step.Core || states[o] == "I")
                    {
                        continue;
                    }
                    hasPeer = true;
                    if (states[o] == "M")
                    {
                        writebacks++;
                        states[o] = "S";
                    }
                    else if (states[o] == "E")
                    {
                        states[o] = "S";
                    }
                }
                states[step.Core] = hasPeer ? "S" : "E";
            }
            else
            {
                if (current == "M")
                {
                    continue;
                }
                if (current == "E")
                {
                    states[step.Core] = "M";
                    continue;
                }
                busTransactions++;
                for (int o = 0; o < coreCount; o++)
                {
                    if (o == step.Core || states[o] == "I")
                    {
                        continue;
                    }
                    if (states[o] == "M")
                    {
                        writebacks++;
                    }
                    states[o] = "I";
                    invalidations++;
                }
                states[step.Core] = "M";
            }
        }

        return new MesiReport(states, invalidations, writebacks, busTransactions);
    }
}
