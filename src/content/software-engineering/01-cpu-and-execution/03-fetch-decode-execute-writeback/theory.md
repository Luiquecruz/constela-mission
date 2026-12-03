# The Fetch-Decode-Execute-Writeback Cycle

Every line of application code, whether written in JavaScript, Python, or C#, eventually runs as a sequence of tiny hardware steps inside a CPU core. This lesson breaks down the four-stage instruction cycle—fetch, decode, execute, and writeback—so you can trace how machine instructions advance the program counter, mutate registers, and trigger control flow.

You need: CPU Boot, Registers and the Clock and Binary, Two's Complement and Floating Point.

## The four stages of an instruction

A single-cycle or multicycle processor executes each machine instruction by moving through four logical phases coordinated by the clock:

```text
+---------+     +----------+     +---------+     +-----------+
|  Fetch  | --> |  Decode  | --> | Execute | --> | Writeback |
+---------+     +----------+     +---------+     +-----------+
  IR = Mem[PC]    split opcode     ALU math or     Reg[dst] =
  PC = PC + 1     & operands       branch check    result
```

1. **Fetch**: The control unit reads the instruction stored at the address inside the **Program Counter (`PC`)** and places it into the **Instruction Register (`IR`)**. It also computes the default next sequential address (`PC + 1` in a word-indexed model, or `PC + instruction_length` in byte-addressed hardware).
2. **Decode**: Combinational logic splits the bits in `IR` into an **opcode** (the operation to perform) and **operand specifiers** (which registers or immediate constants to read and write). The register file reads source register values onto internal buses.
3. **Execute**: The **Arithmetic Logic Unit (`ALU`)** computes sums, differences, bitwise operations, or comparisons. For a conditional jump, the ALU tests the branch condition and selects either the jump target or the sequential next `PC`.
4. **Writeback**: The result from the ALU (or an immediate constant from `LOAD`) is committed into the destination register. Instructions that do not produce a register value—such as conditional branches or `HALT`—skip writeback.

Keeping writeback separate from execution prevents an instruction from corrupting its own inputs mid-cycle: source registers are read during decode, arithmetic finishes during execute, and the destination register changes only at the end of the cycle.

## Control flow and the program counter

Without branches, a program would run straight through memory and stop. Conditional branch instructions such as jump-if-zero (`JZ`) change control flow by overwriting `PC` instead of letting it advance sequentially:

| Instruction | Inputs | Action in Execute / Writeback | Next `PC` |
| --- | --- | --- | --- |
| `LOAD dst, value` | Immediate integer | Places `value` into `dst` | `PC + 1` |
| `ADD dst, srcA, srcB` | Two source registers | Writes `reg[srcA] + reg[srcB]` to `dst` | `PC + 1` |
| `SUB dst, srcA, srcB` | Two source registers | Writes `reg[srcA] - reg[srcB]` to `dst` | `PC + 1` |
| `JZ srcA, target` | Condition register, address | Tests `reg[srcA] == 0` | `target` if zero, else `PC + 1` |
| `HALT` | None | Signals completion; no register write | Stops cycle loop |

In our simulator, `PC` starts at `0`, every general-purpose register (`R0` through `R3`) starts at `0`, and each instruction takes one logical cycle. When `JZ` evaluates its source register and finds `0`, `PC` jumps directly to `target`; otherwise, execution falls through to `PC + 1`. Counted loops—`for` loops or fixed-attempt retry counters—compile down to arithmetic on a counter paired with a conditional jump back to the loop header, whereas flag-polling `while` loops test a condition register and jump without updating a counter.

## Instruction encoding and decoding limits

Hardware decoders are built for a specific **Instruction Set Architecture (`ISA`)**. Fixed-width ISAs (such as ARM AArch64, where every instruction is 32 bits) let the decoder locate the opcode and register fields at fixed bit offsets in a single step. Variable-width ISAs (such as x86-64, where instructions range from 1 to 15 bytes) pack code more densely in memory, at the cost of a complex front-end decoder that must find instruction boundaries before decoding operands.

If the decoder encounters an undefined opcode bit pattern or an invalid register encoding, the CPU raises an illegal-instruction fault (`SIGILL` on Unix-like systems) so the operating system can terminate the faulty process. When a taken branch jumps to an unmapped or non-executable address, the memory-management unit raises an instruction-fetch fault (`SIGSEGV`) during fetch; an untaken conditional branch with an unmapped target does not fetch from that address on real hardware. In our simulator, however, `JZ` targets are validated eagerly against program bounds whenever the instruction executes so malformed jump offsets fail immediately.

## What breaks in production

Infinite loops in compiled machine code happen when a conditional branch keeps jumping backward because its termination condition never becomes zero—for example, an unsigned loop counter underflowing past zero or a spin-wait polling a flag that another thread never updates. That single tight loop pins a CPU core at 100% utilization, starving health-check handlers and event loops until an orchestrator kills the container. Another common failure is `SIGILL` crashes right after deployment when a binary compiled with newer CPU vector extensions runs on older cloud instances whose decoders do not recognize those opcodes.

## Common mistakes

- **Overwriting `PC` on every jump instruction.** A conditional branch like `JZ` must only update `PC` to `target` when its source register equals zero; otherwise it must advance sequentially to `PC + 1`.
- **Advancing `PC` after jumping.** Updating `PC` unconditionally at the end of a cycle pushes a taken branch one instruction past its intended target.
- **Validating jump targets only when the branch is taken.** In the simulator contract, an out-of-bounds `target` or invalid register specifier is rejected whenever `JZ` executes instead of hiding until runtime input happens to take the branch.

## In practice

When you step line by line in a debugger, inspect bytecode disassembly, or read a flamegraph, you are watching this exact cycle at a higher level of abstraction. Bytecode interpreters such as V8 Ignition and CPython implement a software fetch-decode-execute loop over opcodes (with V8's JIT compiling hot functions to native code), while the .NET CLR normally JIT-compiles CIL methods to native machine instructions before executing them. In the challenge, you will build a deterministic four-register CPU simulator that executes programs cycle by cycle, records the execution trace, and enforces a cycle watchdog.

## Check yourself

1. Why must a processor read source operands before writing back the destination register in the same cycle?
2. How does a conditional branch (`JZ`) turn a linear list of instructions into a `while` loop?
3. What happens on real hardware if a program attempts to decode an unknown opcode, and why should a simulator mirror that behavior?
