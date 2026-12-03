Degrade `icState` permanently to `'megamorphic'` as soon as the cached shape set size exceeds `maxPolymorphicShapes`; even previously seen shapes pay `megaPenaltyNs` once `'megamorphic'` is reached.

---

On an optimizing-tier type mismatch (`event.isNumericType !== speculatedNumeric`), charge both `deoptPenaltyNs` and `interpreterCostNs`, reset `hotness` to `0`, and bail back to `'interpreter'` without promoting on that same event.

---

Charge the current tier cost for the call BEFORE flipping `tier` when `hotness` crosses `baselineThreshold` or `optimizeThreshold`.
