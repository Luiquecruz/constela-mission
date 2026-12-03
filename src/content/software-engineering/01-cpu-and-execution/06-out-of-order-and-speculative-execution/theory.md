# Out-of-Order and Speculative Execution

In a strict in-order pipeline, a single slow instruction—such as a load waiting hundreds of cycles on DRAM—freezes every instruction queued behind it, even independent arithmetic that already has all its inputs ready. Modern server processors break through that bottleneck using **out-of-order** and **speculative execution**, executing ready work around stalls while preserving the illusion of sequential execution.

You need: Pipeline Bubbles and Branch Misprediction.

## Register renaming and false dependencies

Compilers target a small architectural register set (such as 16 general-purpose registers), so consecutive independent blocks frequently reuse the same register names. Reusing names creates **false dependencies**:

- **Write-After-Read (WAR)**: instruction 2 writes register `R1` after instruction 1 reads `R1`. Executing instruction 2 early would overwrite instruction 1's input.
- **Write-After-Write (WAW)**: instruction 2 writes `R1` after instruction 1 writes `R1`. Swapping them would leave the wrong final value in `R1`.

Neither WAR nor WAW represents real data flow—only a shortage of architectural names. **Register renaming** solves this in hardware using a **Register Alias Table (RAT)** that maps each architectural register write onto a fresh entry from a much larger pool of hidden **physical registers**. By giving each write its own physical storage slot, WAR and WAW collisions vanish, leaving only true **Read-After-Write (RAW)** data dependencies.

## Reservation stations and the Reorder Buffer (ROB)

Once decoded and renamed, instructions flow into **reservation stations** (issue queues) and simultaneously reserve an ordered slot in the **Reorder Buffer (ROB)**:

1. **Out-of-order issue**: each reservation station tracks the readiness of its physical source operands. As soon as an instruction's true operands are ready and an execution unit (ALU, load port, FPU) is free, it executes immediately—even ahead of older stalled instructions.
2. **In-order retirement**: completion status stays tracked inside the ROB rather than immediately updating architectural state (modern cores store speculative result values in a separate physical register file while the ROB tracks program order and completion flags, whereas older designs buffered results inside ROB entries). The commit unit retires instructions strictly in original program order from the head of the ROB.

In-order retirement guarantees **precise exceptions**: if an older load hits a page fault or an instruction divides by zero, the hardware flushes all younger entries from the ROB before transferring control to the OS fault handler. Software observes exact sequential program semantics, even though instructions executed out of order under the hood.

## Speculative execution and transient side channels

Waiting to confirm every conditional branch before dispatching instructions into reservation stations would starve the out-of-order engine. Instead, the core combines branch prediction with **speculative execution**: it renames, dispatches, and executes instructions from the predicted path right into the ROB. If the branch later confirms correct, those speculative instructions retire smoothly with zero bubbles; if the branch mispredicted, the ROB discards them cleanly.

Although rolled-back **transient instructions** never alter architectural registers, they still interact with shared microarchitectural state—loading lines into CPU data caches or priming branch predictors while executing speculatively past bounds or authorization checks. **Spectre-class side-channel vulnerabilities** exploit this gap: an attacker tricks the predictor into speculatively reading out-of-bounds memory and encoding secret bytes into cache-line fetches, then times subsequent memory accesses to reconstruct secrets without ever breaking architectural isolation.

## What breaks in production

Rolling out kernel and microcode mitigations against speculative side channels (such as retpolines, indirect branch prediction barriers, and kernel page-table isolation) adds measurable overhead to syscall-heavy network proxies, virtualized storage paths, and hypervisor transitions, shrinking effective fleet capacity without any change to application code. Conversely, running untrusted multi-tenant code with mitigations disabled exposes cross-process or cross-VM memory through cache timing. Separately, code built around serialized pointer chasing fills the ROB behind one stalled load until the window cannot admit newer independent instructions, throttling IPC even on wide out-of-order cores.

## Common mistakes

- **Assuming out-of-order hardware breaks single-threaded program order.** In-order retirement through the ROB preserves exact sequential semantics and precise exceptions for every single thread.
- **Assuming squashed speculative instructions leave zero trace.** Even when the ROB discards transient results, cache fills and branch predictor updates remain observable through timing side channels.
- **Writing single-accumulator serial loops in hot compute paths.** Chaining every iteration onto one accumulator creates a true RAW dependency that prevents out-of-order execution from parallelizing work across execution ports.

## In practice

In CPU-intensive loops (checksums, aggregations, vector scans), break artificial RAW chains by splitting work across two or four independent accumulator variables so the out-of-order engine can saturate multiple ALUs concurrently. In cloud benchmarking, inspect `/sys/devices/system/cpu/vulnerabilities/` on Linux hosts so load tests run under the exact same speculation mitigations deployed in production, and isolate untrusted workloads in separate processes or micro-VMs.

## Check yourself

1. Why does register renaming eliminate WAR and WAW dependencies while preserving RAW dependencies?
2. How does the Reorder Buffer enable both out-of-order execution and precise exceptions?
3. Why can a speculatively executed bounds-check bypass still leak data even though its architectural results are discarded?
