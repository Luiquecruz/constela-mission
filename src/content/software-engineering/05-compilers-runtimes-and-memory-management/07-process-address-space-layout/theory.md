# Process Address Space: Text, Data, BSS, Heap, and Stack

When the operating system launches an executable, every process receives its own isolated **virtual address space**—an illusion of flat contiguous memory mapped onto physical DRAM frames by the hardware MMU. Inside that virtual map sit five classic segments—**Text**, **Data**, **BSS**, **Heap**, and **Stack**—each enforcing strict permissions and distinct growth rules.

You need: Memory Physics: SRAM vs. DRAM and Execution Runtimes: V8, CPython, and the .NET CLR.

## Static Segments: Text, Initialized Data, and BSS

The lowest virtual addresses contain the program's fixed compile-time sections loaded straight from the executable image:

- **Text (`.text`):** Stores compiled CPU machine instructions (`R-X`: readable and executable, strictly non-writable). Sharing immutable Text pages read-only lets 50 worker processes share the exact same physical RAM pages! Attempting to jump to data or overwrite code instructions triggers a hardware segmentation fault (`SIGSEGV`).
- **Initialized Data (`.data` + `.rodata`):** Holds global and static variables explicitly initialized in source code (`const TAX_RATE = 0.08`, literal strings). Read-only constants sit in `.rodata` (`R--`), while mutable globals sit in copy-on-write `.data` (`RW-`).
- **BSS (`.bss`, Block Started by Symbol):** Reserves space for uninitialized or zero-initialized global and static buffers (`static char ring[1_048_576];`). Crucially, `.bss` takes virtually **zero bytes inside the binary file on disk**: the executable header records only its byte size, and the OS kernel lazily maps zero-filled anonymous memory pages on first access.

## Dynamic Segments: Heap vs. Stack

Above static segments lie two dynamic regions growing toward one another across the vast middle of virtual memory:

- **Heap (`RW-`, grows upward toward higher addresses):** Managed explicitly (`malloc`/`free`) or by runtime garbage collectors for objects whose lifetimes outlive a single function call or whose sizes are only known at runtime. Operating systems expand heaps via `brk`/`sbrk` or anonymous `mmap` regions.
- **Stack (`RW-`, grows downward toward lower addresses):** Every OS thread allocates its own contiguous **call stack** anchored by an unmapped **guard page** at the bottom. Pushing function calls subtracts from the Stack Pointer (`SP`) in nanoseconds—requiring zero free-list searches or lock contention—and popping adds back cleanly.

In multi-threaded servers, ASLR (Address Space Layout Randomization) randomizes segment base offsets at startup to thwart predictable pointer-corruption exploits, while shared libraries and memory-mapped files (`mmap`) occupy the middle region between the heap and thread stacks.

## What breaks in production

Hard-coding giant global lookup buffers without realizing `.data` vs. `.bss` behavior bloats container image pulls unnecessarily if initialized with non-zero patterns—while omitting writable/executable boundaries (`W^X`) or ignoring OS guard pages leaves services vulnerable to arbitrary code injection or silent adjacent-thread memory corruption when runaway recursion blows past per-thread stack limits.

## Common mistakes

- Confusing `.data` with `.bss`, assuming a 50 MB uninitialized static array inflates the compiled executable file size on disk rather than only expanding virtual RAM upon demand paging.
- Placing multi-megabyte temporary byte arrays on the **Stack** instead of the **Heap**, exhausting fixed per-thread stack limits (`1–8 MiB`) and crashing immediately on deep call paths.
- Treating virtual address allocations (`VmSize`) as identical to physical DRAM consumption (`RSS`), misunderstanding lazy zero-page commitment in `.bss` and `mmap`.

## In practice

Inspect `/proc/<pid>/maps` (`vmmap` on macOS) during incident triage to separate executable `.text` regions, anonymous heap `mmap` arenas, shared libraries, and thread stacks; keep large buffers on managed heaps or reusable arenas, preserve strict `W^X` (`R-X` code vs. `RW-` data) permissions, and track physical Resident Set Size (`RSS`) alongside virtual allocations.

## Check yourself

1. Why does `.text` carry read+execute (`R-X`) permissions without write permission, and how does this save physical DRAM across forked worker processes?
2. Why does a 10 MB static array initialized to all zeros sit in `.bss` rather than `.data`?
3. How do the growth direction and allocation cost of the **Stack** differ from the **Heap**?
