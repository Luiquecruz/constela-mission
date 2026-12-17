# Cache Replacement Policies: LRU and FIFO

When a set in an N-way set-associative cache is full and a new tag misses, the cache controller must pick one resident way to evict. Choosing the right **replacement policy** keeps hot working items inside SRAM and determines how severely streaming scans pollute active state.

You need: Cache Mapping: Direct-Mapped and Set-Associative.

## LRU, Pseudo-LRU, and FIFO

Two fundamental textbook policies illustrate the design space:

- **FIFO (First-In, First-Out):** Treats the set as a circular queue. Lines are evicted strictly in insertion order; cache hits leave queue order untouched. Hardware tracks only a tiny insertion pointer, yet hot lines inserted early are evicted even while actively used.
- **LRU (Least Recently Used):** Tracks recency of every access. On a hit, the accessed line moves to the most-recently-used position; on a miss when full, the least-recently-used line is evicted. Because true LRU needs `log2(N!)` state bits and complex updates above 4 to 8 ways, modern CPUs approximate it with **Tree Pseudo-LRU (PLRU)** or scan-resistant policies like **RRIP** (Re-Reference Interval Prediction).

## Scan Pollution and Belady's Anomaly

Even true LRU suffers when an unblocked scan larger than the cache sweeps through: every new line replaces an old hot line before reuse, flushing the entire working set in one pass. Worse, FIFO exhibits **Belady's anomaly** on certain access sequences—increasing cache ways can counterintuitively *increase* misses under FIFO because eviction boundaries shift unfavorably, whereas stack algorithms like true LRU never suffer Belady's anomaly.

By contrast, an optimal clairvoyant policy (**Belady's MIN**) evicts whichever line will not be needed for the longest time in the future, serving as the theoretical benchmark against which online hardware policies are evaluated.

## What breaks in production

An in-memory session or metadata cache using plain FIFO eviction drops heavily queried authentication keys simply because they were inserted early, forcing recurring cold database lookups and tail-latency spikes right when load climbs. Conversely, switching an unpartitioned LRU cache into a workload that occasionally runs full-table scans wipes out hot lookup keys completely unless scan resistance or cache partitioning is applied.

## Common mistakes

- Updating recency order on cache hits under FIFO when FIFO must preserve original insertion order strictly regardless of how many hits occur.
- Forgetting to move a hit line to the most-recently-used end under LRU, accidentally turning an LRU implementation into plain FIFO eviction behavior.
- Expecting hardware 16-way L3 caches to implement exact mathematical LRU rather than tree-PLRU or adaptive RRIP approximations.

## In practice

Use LRU (or scan-resistant segmented LRU / W-TinyLFU in software caches) whenever hit recency predicts future reuse, and verify that cache hits actually refresh eviction priority in your implementation rather than degrading into FIFO order. When workloads mix hot point lookups with cold scans, prefer scan-resistant or partitioned policies.

## Check yourself

1. Given a 2-way set receiving tags `[1, 2, 1, 3]`, which tag remains resident after `3` under LRU versus under FIFO?
2. Why do 16-way hardware caches use Pseudo-LRU or RRIP instead of exact LRU?
3. What is Belady's anomaly, and why does LRU avoid it while FIFO does not?
