# Ahead-of-Time Compilation Trade-Offs

Just-in-Time compilers extract astonishing peak throughput by optimizing directly for observed runtime behavior, yet pay two undeniable taxes: **cold-start warm-up delay** and **runtime compiler memory**. **Ahead-of-Time (AOT)** compilation shifts all parsing, IR optimization, and machine-code emission strictly to build time—trading dynamic runtime specialization for instant deterministic startup and compact footprints.

You need: JIT Deoptimization and Type Stability.

## Instant Startup and Lean Memory Footprints

Compiling completely to native machine code during CI/CD changes runtime execution radically:

- **Zero Warm-Up Latency:** The process opens straight into optimized native CPU instructions on instruction cycle one. Functions hit peak throughput on their very first invocation—eliminating P99 startup spikes in serverless FaaS handlers, CLI tools, and rapidly autoscaled containers.
- **No JIT Compiler or Interpreter in RAM:** Because no bytecode needs runtime lowering, compilation workers, AST caches, profiling counters, and unoptimized bytecode buffers vanish completely from production RAM—shrinking container memory footprints sharply.
- **Tree Shaking and Binary Trimming:** Static reachability analysis strips unreferenced framework classes and standard-library functions before linking, keeping standalone deployment images tiny.

Moreover, locked environments such as iOS and strict high-security embedded sandboxes forbid allocating writable-executable (`W^X` mutable JIT) memory pages at runtime, making AOT mandatory.

## Where JIT Still Outperforms Plain AOT

Static AOT binaries compile once without seeing real production inputs across polymorphic deployments:

- **Closed-World Reflection Limits:** Dynamic runtime class loading, runtime `eval`, proxy code generation, and reflection-heavy dependency injection containers break unless every target type is preserved statically upfront.
- **Speculative Devirtualization and Target Tuning:** A JIT sees exact concrete subclasses and the host server's exact AVX/NEON hardware extensions live at runtime, enabling speculative devirtualization (`devirt`) and CPU-specific vector widths that portable x86-64 baseline AOT binaries cannot safely emit without degrading older CPUs.
- **Peak Throughput via Live Branch Profiling:** Without runtime hotness feedback, plain AOT guesses which error branches are cold and which interfaces have one dominant implementation. **Profile-Guided Optimization (PGO)** bridges much of that gap by recording a representative staging run's branch counts and feeding those profiles back into the final AOT build!

## What breaks in production

Moving an enterprise API built around runtime reflection, dynamic ORM proxies, and runtime expression compilation blindly to Native AOT causes sudden runtime `MissingMetadataException` crashes on rare serialization endpoints—while conversely, deploying an un-warmed JIT-heavy service behind serverless scale-to-zero auto-scalers subjects cold users to multi-second initial request timeouts while JIT tiers scramble to compile framework startup routes under CPU throttling.

## Common mistakes

- Assuming AOT automatically yields faster peak steady-state loop throughput than a warmed-up JIT when interface dispatch and CPU-microarchitecture specialization actually favor live JIT profiling.
- Deploying Native AOT on reflection-heavy serialization frameworks without running static trimming analyzers or registering serialization source generators upfront.
- Evaluating cold-start latency using hot long-running load generators instead of measuring request #1 immediately after cold container boot.

## In practice

Choose Native AOT (or stripped static binaries) for serverless functions, Kubernetes edge proxies, CLIs, and strict memory-bounded microservices where cold-start latency and RAM density dominate; pair AOT with Profile-Guided Optimization (PGO) when peak loop throughput matters, and keep Tiered JIT when long-running compute services rely on dynamic specialization or open-world runtime plugins.

## Check yourself

1. Why do serverless FaaS functions and short-lived CLI tools benefit disproportionately from AOT compilation compared to long-lived stateful backends?
2. Give two runtime techniques a JIT compiler can perform using live execution feedback that baseline AOT compilation misses without PGO.
3. Why does static trimming under Native AOT require extra care around reflection-based JSON serializers and dependency injection?
