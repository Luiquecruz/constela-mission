# Average Memory Access Time (AMAT)

Raw L1 hit speed looks impressive on a datasheet, yet real application latency depends on how often requests miss and cascade down into L2, L3, and DRAM. **Average Memory Access Time (AMAT)** turns a multi-level cache hierarchy into one concrete latency equation linking hit times and local miss rates.

You need: The Three Cs: Compulsory, Capacity, and Conflict Misses.

## The Recursive AMAT Equation

For a single cache level backed by DRAM, every access always pays the cache lookup hit time, and only the fraction that misses pays the DRAM penalty:

`AMAT = HitTime_L1 + MissRate_L1 * MissPenalty_L1`

When a cache backs onto another cache level rather than directly onto DRAM, `MissPenalty_L1` is simply the AMAT of the hierarchy starting at L2:

`AMAT = HitTime_L1 + MissRate_L1 * (HitTime_L2 + MissRate_L2 * (HitTime_L3 + MissRate_L3 * RamLatency))`

Notice what happens when L2 receives an access: L2 only sees requests that **already missed L1**. Thus the probability of reaching L3 is `MissRate_L1 * MissRate_L2`, and the probability of stalling all the way to DRAM is `MissRate_L1 * MissRate_L2 * MissRate_L3`.

## Local vs. Global Miss Rates

Beginners frequently confuse **local miss rate** (`misses_at_level / accesses_reaching_level`) with **global miss rate** (`misses_at_level / total_program_accesses`). Writing `HitTime_L1 + MissRate_L2 * RamLatency` or adding local miss rates flatly ignores that L1 already filtered most accesses before L2 ever ran. On the flip side, even a tiny bump in L1 miss rate from `2%` to `8%` quadruples downstream traffic and dominates overall AMAT.

## What breaks in production

When an application adds a subtle indirection or bloats an object layout so L1d miss rate rises by just a few percentage points, engineers often dismiss "94% hit rate" as healthy. Yet because DRAM latency (~100 ns) is roughly 100× slower than L1 (1 ns), jumping from a 1% to a 6% global miss rate lifts AMAT from roughly 2 ns to over 7 ns—cutting effective memory-bound throughput by more than 3× under load.

## Common mistakes

- Adding local miss rates linearly (`mr1 + mr2`) instead of multiplying cumulative conditional probabilities (`mr1 * mr2`) across nested cache levels.
- Evaluating cache performance solely by hit percentage (`95%`) without multiplying miss rate by the 100× DRAM latency penalty.
- Treating `MissRate_L2` as a fraction of all CPU accesses rather than only the fraction of requests that missed L1.

## In practice

Compute per-level latency contributions (`reachProbability * hitTimeNs` for each cache level plus `reachProbability_final * ramLatencyNs`) to see which tier actually dominates execution time before investing effort in tuning L1 versus L3. When profiling memory-heavy loops, shrinking downstream miss penalties almost always pays back far more latency than shaving fractions of a nanosecond off L1 hit times.

## Check yourself

1. If L1 has 1 ns hit time and 5% miss rate backed by 100 ns DRAM, what is the total AMAT?
2. Given L1 `(1 ns, 5%)`, L2 `(4 ns, 20%)`, L3 `(15 ns, 25%)`, and 100 ns DRAM, how much latency does DRAM still contribute?
3. Why does a "95% hit rate" often still represent a severe memory bottleneck?
