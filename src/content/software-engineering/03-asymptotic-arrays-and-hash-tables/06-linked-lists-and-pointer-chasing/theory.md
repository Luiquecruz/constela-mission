# Linked Lists and Pointer Chasing

Introductory textbooks praise singly and doubly linked lists for $O(1)$ middle insertion and deletion. Yet in server benchmarks on modern out-of-order CPUs, traversing a linked list routinely trails traversing a contiguous array by 10× to 50×—even when both visit the exact same logical items. Understanding **pointer chasing** and memory-level parallelism explains why.

You need: Primitive Contiguous Arrays in Hardware and Cache Line Anatomy: The 64-Byte Standard.

## Pointer Overhead and Dependent Load Chains

Each node in a doubly linked list allocates its own heap block holding payload bytes plus two 8-byte pointers (`prev` and `next`) and allocator metadata. Beyond 2× to 4× extra memory consumption, linked traversal suffers two hardware penalties:

- **Zero spatial coalescing:** Heap nodes allocated over time sit at non-adjacent addresses. Following `node.next` fetches an entire 64-byte cache line just to extract one node, wasting most of L1d and L2 capacity.
- **Serialized dependent loads:** In a contiguous array, an out-of-order CPU knows the addresses of `array[i + 1]`, `array[i + 2]`, and `array[i + 3]` immediately and dispatches multiple DRAM misses in parallel (**memory-level parallelism**). In a linked list, the CPU cannot even compute the address of node `i + 1` until DRAM returns the `next` pointer inside node `i`, chaining ~100 ns latency penalties strictly end-to-end.

## When Linked Structures Actually Win

The $O(1)$ insertion claim holds only **after** you already hold a direct pointer/handle to the node; finding that node by index or key still costs an $O(N)$ pointer-chasing walk. Consequently, linked lists appear in production mainly in two specialized forms:

- **Hash-indexed intrusive LRU queues:** An $O(1)$ hash map maps keys directly to doubly linked nodes so evicting or promoting an entry splices pointers in constant time without searching.
- **OS kernel intrusive wait/run queues:** Pre-allocated task structs embed `prev`/`next` fields directly inside existing structs (`task_struct`), avoiding extra dynamic heap allocations while linking thousands of active tasks cleanly.

## What breaks in production

Teams often pick a linked-list queue or subscriber registry to "avoid array resize stalls" on hot request paths. As entries accumulate and get freed across thousands of requests, allocator fragmentation scatters list nodes across random virtual pages. Scanning subscribers or iterating active timers triggers sequential dependent DRAM fetches that defeat hardware prefetchers, blowing up P99 CPU time and starving adjacent requests on the socket.

## Common mistakes

- Assuming linked-list insertion is $O(1)$ end-to-end when locating the insertion position still requires an $O(N)$ pointer-chasing traversal across scattered cache lines.
- Ignoring per-node allocator headers and two 8-byte pointers (`prev`/`next`), which often inflate small-element RAM footprint several fold.
- Using pointer-linked nodes for medium sequential queues where a contiguous array or circular ring buffer outperforms linked allocations by orders of magnitude.

## In practice

Default to contiguous dynamic arrays or circular ring buffers for sequences, stacks, and queues. Reach for doubly linked lists only when you hold direct external handles (such as a hash-map lookup table in an LRU cache) or embed intrusive links inside pre-allocated kernel/pool objects.

## Check yourself

1. Why can an out-of-order CPU overlap multiple cache misses on a contiguous array traversal, yet serialize misses one by one on a linked list?
2. Under what exact precondition is splicing a node out of a doubly linked list truly $O(1)$?
3. Roughly how many extra bytes of pointer overhead does a 64-bit doubly linked wrapper add per 4-byte integer payload before allocator headers?
