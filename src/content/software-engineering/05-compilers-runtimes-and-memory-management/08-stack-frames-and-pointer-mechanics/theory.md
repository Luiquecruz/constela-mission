# Call Stack Frames, Frame Pointers, and Stack Pointers

Every function call allocates a temporary workspace without calling a heap allocator or locking a global free list. Instead, the CPU and compiler cooperate around two registers—the **Stack Pointer (`SP`)** and **Frame Pointer (`FP`)**—bumping contiguous virtual memory downward in constant time per call and unwinding cleanly on return.

You need: Process Address Space: Text, Data, BSS, Heap, and Stack and Contiguous Stacks for Parsers and Undo Logs.

## Downward Growth and Frame Linkage

Because x86-64 and ARM64 call stacks grow from high virtual addresses toward lower addresses, pushing a stack frame subtracts `frameSizeBytes` from `SP`. Each activation record links cleanly back to its caller using a compact fixed prologue:

- **Control Header (`16` bytes):** Saves the caller's `returnAddress` (`8` bytes) and `savedFp` (`8` bytes) right at the entry boundary (`newFp = oldSp - 16`), pinning a deterministic reference point even if dynamic local allocations move `SP` further downward later during execution.
- **Locals and Padding Alignment:** Reserves `localsBytes` below `newFp`, rounding the total frame footprint `16 + localsBytes` upward to a strict power-of-two **`alignmentBytes`** (typically `16` bytes on x86-64 and ARM64 ABIs so SIMD vector spills and 128-bit registers never trap on unaligned addresses).
- **Exact Unwinding:** When a function returns (`popFrame`), reading `savedFp` restores the caller's Frame Pointer immediately and adding `frameSizeBytes` resets `SP` back to the exact pre-call address—requiring zero scanning or garbage collection.

Because frames strictly nest LIFO inside contiguous thread memory, peak stack usage (`peakUsedBytes`) equals the deepest cumulative stack watermark reached along any execution branch rather than the sum of all calls executed across the program's lifetime. Debuggers and CPU stack samplers walk the `savedFp -> framePointer` linked chain backward in nanoseconds to capture live flame-graph backtraces without heavy DWARF symbolication tables!

## What breaks in production

Failing to round frame sizes up to the hardware `16`-byte ABI alignment causes cryptic `SIGBUS` or `SIGSEGV` crashes when compiler-emitted SSE/AVX vector instructions execute inside nested C/runtime callbacks—while forgetting atomic overflow bounds checks leaves partial pointer mutations corrupted when a deep call fails.

## Common mistakes

- Forgetting to align total frame size (`16 + localsBytes`) up to `alignmentBytes`, producing unaligned stack pointers that violate ABI invariants and break SIMD spills.
- Mutating `stackPointer` or pushing a partial frame before checking `usedBytes + frameSizeBytes <= maxBytes`, corrupting snapshot telemetry on overflow.
- Restoring `framePointer` incorrectly instead of loading `frame.savedFp` during frame pop, severing the caller chain.

## In practice

Inspect frame-pointer retention compiler flags (`-fno-omit-frame-pointer`) when enabling continuous production eBPF CPU profiling: preserving valid `savedFp` chains lets sampling profilers unwind stack traces at `99 Hz` with under `1%` CPU overhead without walking heavy DWARF unwind tables.

## Check yourself

1. Why do modern 64-bit ABIs enforce `16`-byte stack frame alignment even when a function allocates only `4` bytes of local integers?
2. How does storing `savedFp` inside every stack frame let debuggers and profilers unwind arbitrary call depths without scanning every local variable?
3. What happens to `SP` and `FP` cleanly when `popFrame` executes?
