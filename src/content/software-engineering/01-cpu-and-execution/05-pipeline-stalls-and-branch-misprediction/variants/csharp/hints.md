Validate `outcomes` (`ArgumentNullException.ThrowIfNull`), `mode` (`"always-taken"`, `"always-not-taken"`, `"two-bit"`), and `penaltyCycles >= 0` before the loop.
---
Keep `int state = 1;` for `"two-bit"` before iterating, compute `bool predicted = state >= 2;`, increment `mispredictions` when `predicted != actual`, and update `state = actual ? Math.Min(3, state + 1) : Math.Max(0, state - 1);`.
---
Use `checked(mispredictions * penaltyCycles)` for total flush penalty and return `1.0` when `outcomes.Count == 0` so division by zero cannot occur.
