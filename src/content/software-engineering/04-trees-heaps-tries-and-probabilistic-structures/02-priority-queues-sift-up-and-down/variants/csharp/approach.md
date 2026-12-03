1. Define a private `HeapNode(string Id, double Priority, long Seq)` and comparator `ComesBefore` breaking ties by `Seq`.
2. Implement `Push`, `Pop` (promoting tail and running `SiftDown` against the smaller child), `Peek`, `Size`, and `IsEmpty`.
3. Implement `PriorityScheduler.ScheduleTopK` pushing items and popping up to `Math.Min(k, items.Count)` entries.
