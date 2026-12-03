Validate `mode`, `penaltyCycles` (`Number.isSafeInteger(penaltyCycles) && penaltyCycles >= 0`), and every `outcomes[i]` using an indexed loop (so sparse holes are also rejected) before iterating.
---
Handle `outcomes.length === 0` explicitly so `accuracy` returns `1` instead of dividing `0 / 0` into `NaN`.
---
Keep `state = 1` for `'two-bit'` before the loop, compute `const predicted = state >= 2`, count a misprediction when `predicted !== actual`, and then update `state = actual ? Math.min(3, state + 1) : Math.max(0, state - 1)`.
