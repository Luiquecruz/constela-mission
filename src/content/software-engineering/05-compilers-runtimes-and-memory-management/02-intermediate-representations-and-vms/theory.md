# Intermediate Representations and Stack vs. Register VMs

Front-ends parse source text into trees, while CPU back-ends emit target-specific machine instructions. Compiling `M` languages to `N` architectures directly requires `M × N` compilers. Splitting the pipeline around an **Intermediate Representation (IR)** reduces that complexity to `M + N` while letting virtual machines execute compact portable bytecode anywhere.

You need: From Source Code to Binary: Lexing, AST, and Semantics and General-Purpose and Status Registers.

## Why Compilers Lower Trees into Linear IR

An AST matches source grammar, not sequential execution order or control flow jumps. **Lowering** converts structured loops, conditionals, and nested expressions into linear instruction blocks (`MOV`, `ADD`, `JZ`, `JMP`) where every branch target is an explicit numeric offset. Once lowered into IR, common optimizer passes—such as constant folding, dead-code elimination, and common subexpression elimination—work identically across every front-end language and hardware target.

Virtual machines execute linear IR bytecode either by holding implicit operands on an **evaluation stack** or by indexing explicit **virtual registers** encoded inside each instruction.

## Stack Machines vs. Register Machines

Both VM designs are Turing-complete, yet they trade bytecode compactness for instruction dispatch overhead:

- **Stack VM (0-address / 1-address):** Instructions such as `ADD` and `SUB` omit source register fields because operands always come from the top of an implicit operand stack (`pop b`, `pop a`, `push a - b`). Bytecode streams stay tiny (1 byte per opcode), making network downloads small and interpreters simple. However, arithmetic loops require explicit `LOAD`, `STORE`, and `PUSH` traffic that drives up `steps` and stack push/pop memory writes.
- **Register VM (3-address):** Instructions encode destination and source registers explicitly (`ADD r2, r0, r1` or `SUB r1, r1, r3`). Bytecode instructions become wider, yet evaluating expressions skips intermediate stack push/pop instructions altogether—executing hot loops in significantly fewer VM dispatch steps.

Popping operands off a stack requires extra care on non-commutative ops (`SUB`, `DIV`): the **topmost** popped value is always the right-hand operand (`b`), while the value beneath it is the left-hand operand (`a`), so `SUB` pushes `a - b` rather than `b - a`.

## What breaks in production

Naive bytecode interpreters ship without strict operand-stack bounds checks, local-slot range checks, or jump-target validation—allowing corrupted bytecode payloads or infinite loop branches to crash runtimes with out-of-bounds reads or spin indefinitely until an operator kills the process. Adding explicit `maxSteps` execution budgets and upfront jump/slot validation isolates untrusted scripts safely inside deterministic latency envelopes.

## Common mistakes

- Popping operands in reversed order on binary stack operations like `SUB`, returning `right - left` instead of `left - right`.
- Skipping validation of jump targets (`JZ` / `JMP`), allowing negative or out-of-bounds instruction pointers instead of rejecting malformed programs upfront.
- Letting unbounded backward `JMP` loops execute without decrementing a deterministic `maxSteps` counter, hanging sandboxed VM workers forever.

## In practice

Runtimes like CPython, the JVM, and WebAssembly build around compact stack-machine bytecode for fast decoding and small binary size, while LuaJIT and Android Dalvik/ART choose register-based bytecode to shrink dispatch loop overhead—before JIT back-ends translate both forms into native hardware register operations.

## Check yourself

1. Why does lowering `a + b * c` into a linear stack bytecode sequence require more dispatch steps than a 3-address register machine?
2. On a stack VM executing `PUSH 10`, `PUSH 3`, `SUB`, why must the second popped element serve as the left operand?
3. What security and reliability hazards do `maxSteps` limits and jump-target bounds checks prevent inside embedded bytecode sandboxes?
