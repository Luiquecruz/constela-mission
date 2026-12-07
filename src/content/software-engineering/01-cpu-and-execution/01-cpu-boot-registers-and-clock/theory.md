# CPU Boot, Registers and the Clock

Every line of backend code you deploy eventually turns into electrical pulses switching billions of transistors on a slice of silicon. Understanding what happens from the instant a processor receives power—how it locates its first instruction, holds state inside tiny on-die storage, ticks to a clock, and hits physical thermal limits—gives you the mental model to diagnose tail-latency spikes and hardware bottlenecks in production.

You need: nothing. This is the first lesson of the track.

## Power-on and the reset vector

A freshly powered processor has unpredictable voltages across its internal circuits and empty caches. Before any operating system or runtime exists, a hardware reset signal establishes an architecture-defined initial execution state: it clears control flags, disables interrupts, and initializes instruction-fetch registers so execution begins at a known **reset vector**.

On x86, reset sets `EIP` to `0xFFF0` while combining it with `CS.BASE` (`0xFFFF0000`) to form physical fetch address `0xFFFFFFF0`; on AArch64, the core fetches from an implementation-defined reset address supplied via `RVBARADDR`. In both architectures, that physical reset location maps to non-volatile firmware storage. The processor fetches its very first instruction from that address, initializes memory controllers and system buses, runs hardware diagnostics, and hands control to the bootloader and finally the operating system kernel. Every process your application runs starts on top of a core that began executing deterministically from that reset entry.

## Registers, the ALU, and microcode

Main memory is orders of magnitude too slow to feed arithmetic circuits directly on every tick. Instead, the core keeps its active working state in **registers**—tiny, ultra-fast storage cells built directly inside the execution engine:

- **Program Counter (PC)**: holds the memory address of the instruction currently being fetched or executed next.
- **Instruction Register (IR)**: holds the raw binary encoding of the instruction currently being decoded by control logic.
- **General-Purpose Registers**: hold operands, intermediate results, and pointers during computation.
- **Arithmetic Logic Unit (ALU)**: the combinational circuit that performs integer addition, subtraction, bitwise logic, and comparisons on register values.

Some machine instructions map directly to one simple hardware operation, such as adding two registers in a single pass through the ALU. More complex instructions—such as string scans, atomic compare-and-swap sequences, or CPU mode switches—are decoded by the control unit into a sequence of smaller internal micro-operations stored in fast on-die memory called **microcode**. Firmware updates from hardware vendors patch microcode at boot or runtime to fix silicon errata and close security side channels without replacing physical chips.

## Clock cycles, IPC, and the power wall

A crystal oscillator and phase-locked loop drive the processor **clock**, a square wave whose rising edges coordinate state transitions across flip-flops. One full pulse is a **clock cycle**. At 4 GHz, a core experiences 4,000,000,000 clock ticks per second—about 0.25 nanoseconds per tick.

Clock speed alone does not measure work completed, because not every instruction finishes in one cycle and modern cores retire multiple instructions simultaneously. Actual throughput per core depends on **Instructions Per Cycle (IPC)**:

```text
Throughput (instructions/sec) = Clock Frequency (cycles/sec) x IPC
```

If a core runs at 3 GHz with an IPC of 2.0, it retires 6,000,000,000 instructions per second—more work than a 4 GHz core stalled down to an IPC of 1.0 due to memory waits.

For decades, shrinking transistors allowed engineers to lower operating voltage while cranking up clock frequency, keeping power density roughly constant. That scaling broke down once voltage could no longer drop safely without causing transistor leakage. Because dynamic power grows quadratically with voltage and linearly with frequency, pushing sustained all-core clock speeds much past 4–5 GHz causes heat density that server cooling cannot dissipate; even when individual cores turbo briefly toward 6 GHz under light load, sustained server capacity cannot rely on clock scaling alone. Rather than raising frequency indefinitely, processor architects shifted to higher IPC (wider execution units, deeper pipelines, larger caches) and **multicore designs** that place many independent cores on one die.

## What breaks in production

When hardware runs near its thermal or power envelope under sustained bursts, **thermal throttling** silently cuts clock frequency—sometimes from 3.5 GHz down to 1.2 GHz—to keep silicon below its junction temperature limit. In multi-tenant cloud fleets, a noisy neighbor or clogged rack cooling causes sudden P99 latency spikes even though application code and request rates did not change. Separately, unpatched CPU **microcode** errata can cause rare register corruption under specific instruction sequences, while security microcode mitigations applied during fleet maintenance can suddenly reduce IPC on syscall-heavy or branch-heavy workloads, breaking capacity assumptions overnight.

## Common mistakes

- **Equating higher GHz with proportional speedup.** Memory-bound services spend cycles waiting on RAM, so a faster clock raises power draw without proportionally improving IPC or request throughput.
- **Assuming single-threaded code scales with newer hardware.** Because raw clock speeds plateaued at the power wall, hardware generations add cores and execution width rather than doubling single-thread clock rates.
- **Ignoring host hardware telemetry during latency incidents.** Debugging P99 regressions exclusively inside application logs misses thermal throttling, power-saving governors, and mismatched microcode versions across fleet nodes.

## In practice

When profiling a CPU-bound service, look beyond aggregate CPU utilization percentages. Inspect hardware performance counters for IPC (`instructions / cycles`), verify that all fleet hosts run identical microcode revisions, and monitor core frequency alongside thermal throttling events. If a single thread saturates one core while other cores sit idle, architectural concurrency—not a faster clock—is the lever that unlocks throughput.

## Check yourself

1. Why can a 3 GHz processor executing at an IPC of 2.4 outperform a 4 GHz processor stuck at an IPC of 1.2?
2. Why do x86 and AArch64 reset sequences initialize instruction-fetch state to a reset vector before any bootloader or OS runs?
3. Why did CPU designers switch from chasing higher clock frequencies to adding execution width and multiple cores?
