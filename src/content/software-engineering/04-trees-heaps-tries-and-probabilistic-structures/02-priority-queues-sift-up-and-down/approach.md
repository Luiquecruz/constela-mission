1. Define a comparator `isHigherPriority(a, b)` comparing `a.priority < b.priority` and falling back to `a.seq < b.seq` on ties.
2. Implement `push` (append + `siftUp` returning swap count), `pop` (root extraction + tail promotion + `siftDown` choosing smaller child), `peek`, and getters.
3. Implement `scheduleTopK` validating dense inputs and non-negative `k`, pushing into `MinPriorityQueue`, and popping `Math.min(k, items.length)` items.
