Inside `Search(word)`, return `Found = true` only when reaching the last character node AND `node.IsTerminal` is true.

---

On `Delete`, walk the recorded path backward and unlink nodes with `!node.IsTerminal && node.Children.Count == 0`, decrementing `_nodeCount`.

---

Sort sibling characters with `char.CompareTo` / `StringComparer.Ordinal` inside `Autocomplete`, and use `Assert.SequenceEqual` in tests.
