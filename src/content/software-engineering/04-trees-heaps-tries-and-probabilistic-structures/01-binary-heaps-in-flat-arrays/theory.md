# Binary Heaps in Flat Contiguous Arrays

Trees normally evoke heap-allocated nodes connected by explicit `left` and `right` pointers. A **binary heap** rejects pointer-chasing altogether: because a binary heap is always a **complete binary tree**, it maps every level cleanly from left to right onto one flat contiguous array with zero pointer overhead.

You need: Primitive Contiguous Arrays in Hardware and Linked Lists and Pointer Chasing.

## Arithmetic Navigation Without Child Pointers

In a zero-based array representation of a binary heap, node `i` locates its relatives using pure integer shifts and additions:

- **Parent index:** `Math.floor((i - 1) / 2)` (for `i > 0`).
- **Left child index:** `2 * i + 1`.
- **Right child index:** `2 * i + 2`.

This **implicit tree layout** delivers two huge hardware advantages. First, saving 16 bytes of child pointers per node shrinks memory usage and packs multiple upper-level tree nodes into every 64-byte cache line—near the root (`0..15`), top comparisons all hit inside L1d! Second, pushing or popping touches only `O(log N)` contiguous array offsets along a bounded root-to-leaf path, never calling the heap allocator per tree node.

## Heap Order Invariant and Bottom-Up `O(N)` Heapify

In a **min-heap**, every parent key is less than or equal to both of its children (`key[parent] <= key[child]`), guaranteeing the global minimum sits permanently at index `0` (`O(1)` peek). Unlike a binary search tree, siblings have zero left-vs-right ordering constraint—a heap is a *partially* ordered structure optimized strictly for extremes and fast updates.

Building a heap by inserting `N` items one by one takes $O(N \log N)$ swaps, whereas **Floyd's bottom-up heapify** sifts internal nodes downward from `floor(N / 2) - 1` back to `0`. Because half of all nodes are leaves (`0` downward work) and a quarter sit one level above leaves (`<= 1` swap), total heapify work converges to an exact **$\Theta(N)$** linear series!

## What breaks in production

Timeout wheels, retry schedulers, and job dispatchers built by sorting an entire array on every incoming task (`O(N log N)` per push) or scanning unordered lists linearly for the next deadline (`O(N)` per tick) collapse under thousands of pending timers. Conversely, custom node-pointer heaps allocate millions of tiny heap nodes across GC cycles, hurting tail latency with cache misses and collector pressure even while theoretical complexity stays `O(log N)`.

## Common mistakes

- Confusing 0-based child formulas (`2 * i + 1` and `2 * i + 2`) with 1-based textbook formulas (`2 * i` and `2 * i + 1`), reading sibling slots or slipping out of bounds.
- Assuming a min-heap keeps its backing array globally sorted in ascending order rather than maintaining only the local parent-before-child invariant.
- Sorting an entire backlog with `O(N log N)` full sorting just to read the top `K` smallest deadlines when a contiguous heap yields `K` winners in `O(N + K log N)`.

## In practice

Always store binary heaps inside a flat dynamic array rather than allocating pointer-linked node objects. Keep child indexing consistent (`0`-based `2*i+1`/`2*i+2`), and use Floyd's bottom-up `O(N)` heapify whenever initializing a scheduler or top-`K` selector from an existing batch.

## Check yourself

1. In a 0-based flat binary heap of 15 items, which indices are the children and parent of node `3`?
2. Why does Floyd's bottom-up heap construction run in $\Theta(N)$ instead of $\Theta(N \log N)$?
3. Why is the array `[1, 5, 2, 10, 8, 3, 4]` a valid min-heap even though `5 > 2`?
