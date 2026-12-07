# Priority Queues with Sift Up and Sift Down

A **priority queue** powers OS task dispatchers, timer wheels, A* pathfinders, and load-shedding queues where the lowest deadline or highest severity item must exit next regardless of arrival order. Backed by a flat contiguous binary min-heap, both insertion (**sift up**) and extraction (**sift down**) preserve heap order in $O(\log N)$ swaps.

You need: Binary Heaps in Flat Contiguous Arrays.

## Sift Up, Sift Down, and FIFO Tie Breaking

Two symmetric repair loops preserve the min-heap invariant across every mutation:

- **Push (`siftUp`):** Append the incoming entry at the array tail (`size - 1`) and repeatedly swap with `parent = floor((i - 1) / 2)` whenever the child outranks the parent. Return total swaps executed during insertion.
- **Pop (`siftDown`):** Save root element `0`, move the tail element into slot `0` (shrinking length by `1` to avoid shifting all remaining elements left), and repeatedly swap down with whichever existing child—left `2*i + 1` or right `2*i + 2`—is **strictly smaller**. Stopping early as soon as neither child beats the current node bounds work cleanly to tree height.

Equal-priority stability requires an explicit monotonic insertion sequence number (`seq = 0, 1, 2, ...`): comparing `(a.priority !== b.priority ? a.priority < b.priority : a.seq < b.seq)` ensures ties always drain in deterministic FIFO order without relying on runtime sort stability.

## Scheduling Top-`K` Urgent Jobs

Extracting the top `k` lowest-priority tasks via `scheduleTopK` pushes incoming items into `MinPriorityQueue` and pops `min(k, items.length)` items, avoiding full $O(N \log N)$ array sorting when only a tiny urgent batch is needed from thousands of queued requests.

## What breaks in production

Task retry queues built around binary heaps commonly ship with two critical bugs: failing to compare **both** children during `siftDown` (picking left over a smaller right child and leaving a broken sub-heap root), or storing bare numeric priorities without an insertion sequence counter—causing same-priority customer tickets queued minutes apart to starve behind newer arrivals indefinitely.

## Common mistakes

- Sifting down against only the left child (`2 * i + 1`) without checking whether the right child (`2 * i + 2`) is even smaller, silently corrupting subsequent `pop` ordering.
- Omitting a monotonic insertion counter (`seq`) for equal-priority comparisons, causing arbitrary non-FIFO execution order after heap rotations reorder equal items.
- Checking `siftDown` bounds only on `left < len` and indexing `right` unconditionally when `right === len` at the last internal node.

## In practice

Pair every heap item with a monotonic sequence integer whenever FIFO order matters among equal priorities. Inside `siftDown`, guard `right < len` explicitly, pick `smallest` across `[current, left, right]`, and break out as soon as `smallest === current`.

## Check yourself

1. If slot `0` receives value `10` with children `left = 8` and `right = 2`, what breaks if `siftDown` compares only with `left` and swaps?
2. Why does removing root `0` move the tail element to index `0` instead of calling `shift()`?
3. How does an internal monotonic `seq` counter restore FIFO order across equal-priority jobs despite arbitrary tree swaps?
