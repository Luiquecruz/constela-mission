Represent heap nodes with `Dictionary<string, HeapObject>` (`StringComparer.Ordinal`) and run an iterative `Queue<string>` mark traversal seeded from `_roots`, sweeping unmarked objects afterward.
