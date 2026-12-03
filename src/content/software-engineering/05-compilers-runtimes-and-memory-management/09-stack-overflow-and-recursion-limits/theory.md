# Stack Overflow and Recursion Depth Limits

Unlike the Heap—which grows dynamically up toward gigabytes of system RAM—every OS thread and managed runtime enforces a tight ceiling on its **call stack**. Exceeding that cap via runaway or data-driven recursion crashes the entire worker process instantly when the thread pointer hits an unmapped **guard page** or triggers a runtime depth error.

You need: Call Stack Frames, Frame Pointers, and Stack Pointers.

## Why Thread Stacks Stay Small

Each thread reserves contiguous stack address space upfront (`1 MiB` default on Windows threads, `512 KiB–8 MiB` on Linux/macOS threads depending on `ulimit -s`). Keeping per-thread stacks modest allows servers to spawn hundreds of threads or coroutines without starving virtual address space. Every nested recursive call consumes one aligned frame holding its return address, saved frame pointer, spilled registers, and local buffers:

- **Shallow local buffers (`64` bytes/frame):** Fits ~16,000 calls inside a `1 MiB` native thread stack.
- **Managed safety caps (e.g., `1,000` frames in CPython):** High-level interpreters enforce an explicit frame counter limit (`RecursionError`) well before corrupting or blowing past native C-stack guard pages.
- **Large per-frame structs (`16 KiB` local array):** Drops maximum safe recursion depth from `16,000` down to barely `60` nested calls before crashing immediately!

## Tail-Call Optimization Limits and Iterative Rewrites

Functional textbooks often promise **Tail-Call Elimination (TCE)**—replacing a final `return f(n - 1)` call with a direct jump reusing the current stack frame in $O(1)$ space. In production mainstream runtimes, relying blindly on TCE is dangerous:

- **V8, CPython, and standard C#/JVM debug builds do NOT apply general tail-call elimination**, primarily because overwriting frames destroys clean stack traces needed for debuggers, exception unwinding, and security frame inspection.
- **Depth-First Graph or Tree Traversals on Skewed Data:** A recursive tree height walk passes tests on balanced `log2(N)` trees, then detonates in production when a customer uploads a skewed linear chain `50,000` nodes deep!

Rewriting deep graph traversals and AST walkers to maintain an explicit **heap-backed explicit stack array** converts risky $O(D)$ stack-frame depth into safe $O(D)$ heap memory bounded only by RAM and explicit iteration limits.

## What breaks in production

A recursive JSON schema validator or hierarchical organization-chart resolver survives QA effortlessly on 15-level trees, then takes down every worker node in production (`SIGSEGV` / uncatchable `StackOverflowException`) when an imported cyclic parent link or 25,000-element linked rule chain enters the endpoint—bypassing `try/catch` blocks entirely because native stack exhaustion cannot safely execute exception unwind handlers!

## Common mistakes

- Relying on implicit compiler tail-call optimization across V8, CPython, or standard CLR builds where stack frames are preserved intentionally for stack trace integrity.
- Writing recursive DFS over untrusted user-supplied trees, ASTs, or DAGs without enforcing an explicit depth cap or switching to an explicit heap stack loop.
- Raising interpreter recursion limits blindly instead of eliminating deep recursion, risking abrupt uncatchable native C-stack segmentation faults.

## In practice

Convert production tree traversals, JSON walkers, and expression evaluators over untrusted payloads into explicit iterative loops backed by a heap array stack paired with a `visited` set and `maxDepth` check; reserve thread-stack recursion strictly for small balanced trees with mathematically bounded $O(\log N)$ depth (such as balanced AVL/Red-Black traversals under ~64 levels).

## Check yourself

1. Why is `StackOverflowException` fatal and uncatchable in native/CLR runtimes once a thread steps onto the stack guard page?
2. How does switching a recursive tree traversal to an explicit loop + heap-allocated array stack resolve stack overflow risk on `100,000`-node skewed chains?
3. Why do CPython and V8 generally decline to optimize tail recursion away in production builds?
