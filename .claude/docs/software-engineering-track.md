# Software Engineering track

Spec and content standards of the Software Engineering track (`src/content/software-engineering`), designed from `.claude/specs/software-engineering-fundamentals-track.md`. `src/verify/software-engineering.test.ts` enforces every rule marked *(checked)*; the rest is reviewed by hand.

## Decisions

| Decision | Choice | Reason |
| --- | --- | --- |
| Track id | `software-engineering` | Folder and route slug. |
| Title / short title / monogram | `Software Engineering` / `Engineering` / `SE` | `shortTitle` is the word behind the home carousel, not a navigation label. |
| Order | `0` | Places the foundational track first once enabled. |
| Languages | `"languages": ["node", "python", "csharp"]` | Learners pick TypeScript on the Node.js engine, Python on the Python engine (Pyodide), or C# on the C# engine (.NET WebAssembly and Roslyn) in the editor toolbar. Every challenge models the same hardware, runtime, OS, network, distributed-systems, SRE, security, or FinOps mechanism with identical behavior and tests across all three languages. Quiz-only lessons never start an engine. |
| Version label | `Hardware · data structures · runtimes · distributed systems · SRE · FinOps` | Timeless topic label, never a date or release number (see "No dates"). |
| Visibility | `TRACK_FLAGS['software-engineering'] = 'wip'` | Visible to learners with a `WIP` badge while modules 07–14 are released gradually; flipped to `true` after all 14 modules (160 lessons) are complete. |
| Accent | `#ede4d2` (`237 228 210`, neutral) | Neutral warm silicon tone (saturation below 15%), AA contrast on `void`, `panel`, and `elevated` and under `#0a0f18`, exempt from hue collisions when enabled. |
| Blueprint glyph | Silicon die with radiating bus traces | 48 × 48 canvas inside `[6, 42]`, 6 stars, key star `[24, 24]`, defined in `src/entities/track/trackGlyphs.ts`. |

## Content standards

- **English only.**
- **Chronological order** — a lesson never relies on a concept introduced by a later lesson. The `You need:` line after the introduction paragraph names earlier lessons by their exact `meta.json` titles, each optionally followed by a note in parentheses, joined by commas and `and` *(checked)*. The first lesson reads `You need: nothing. This is the first lesson of the track.`
- **No bridges** *(checked)* — no comparison with another programming language or ecosystem (`## Coming from`, "if you know Java", "like in Python", PHP or Magento names). Naming a language runtime as part of the engineering mechanism (V8 hidden classes, CPython reference counting, CLR generational GC, Rust services) is content, not a bridge.
- **No dates** *(checked)* — lessons, `track.json`, and `module.json` carry no changelog, release notes, `Status as of`, years after `in`/`since`/`as of`, ISO dates, or month-year pairs (`src/verify/noDates.ts`). Large numbers use comma separators (`86,400`, `100,000`) so they never read as years. Volatile product prices or limits are expressed as mechanisms rather than point-in-time quotes.
- **Theory template** *(checked)* — `# <Title>`, exactly one introduction paragraph, a `You need: …` paragraph before the first `##`, at least one concept `##` section, and the closing four `##` sections in exact order:
  1. `## What breaks in production` (`>= 40` words *(checked)*) — concrete production failure modes (tail latency spikes, OOM, cache misses, cascading failures, security exploits, or cloud cost blowups).
  2. `## Common mistakes` (2–4 bullets, 60–180 words *(checked)*) — the beginner mistake caught by the challenge test is the first bullet.
  3. `## In practice` — actionable diagnostic or design guidance.
  4. `## Check yourself` (2–4 numbered questions *(checked)*).
- **Length** *(checked)* — 500–1,500 words in `theory.md`.
- **Concepts** *(checked)* — `concepts.json` with 4–8 terms, each `description` ending with a period.
- **Quiz** *(checked)* — 5 or 6 questions, 4 distinct options each, `explanation` over 40 characters naming the mechanism, at least 2 different answer indexes, and no index used by more than half of the questions.
- **Resources** *(checked)* — 2–6 `https` links on official hardware, runtime, OS, networking, distributed-systems, SRE, security, FinOps, or standards/academic primary domains (`RESOURCE_HOSTS` in `src/verify/software-engineering.test.ts`):
  - Hardware & architecture: `www.intel.com`, `developer.arm.com`, `www.amd.com`, `ieeexplore.ieee.org`, `standards.ieee.org`, `www.agner.org`, `www.akkadia.org`
  - OS, kernel & runtimes: `lwn.net`, `www.kernel.org`, `man7.org`, `docs.kernel.org`, `v8.dev`, `docs.python.org`, `peps.python.org`, `learn.microsoft.com`, `nodejs.org`
  - Web & networking standards: `developer.mozilla.org`, `www.rfc-editor.org`, `datatracker.ietf.org`, `httpwg.org`
  - Cloud, SRE, distributed systems & databases: `sre.google`, `research.google`, `builder.aws.com`, `docs.aws.amazon.com`, `cloud.google.com`, `docs.cloud.google.com`, `martinfowler.com`, `dora.dev`, `www.postgresql.org`, `rocksdb.org`, `raft.github.io`, `jepsen.io`, `opentelemetry.io`
  - Security, FinOps, org design & research: `owasp.org`, `csrc.nist.gov`, `www.finops.org`, `teamtopologies.com`, `github.com`, `dl.acm.org`, `www.usenix.org`, `arxiv.org`, `cacm.acm.org`
- **Tags** *(checked)* — `practice` when the lesson has a challenge or `theory` otherwise, plus any of `core`, `performance`, `architecture`, `security`, `sre`, `capstone`.

## Deterministic browser simulation rules

Every graded challenge runs inside the browser (Node.js sandbox iframe, Pyodide Web Worker, or .NET WebAssembly/Roslyn Web Worker) with zero real OS threads, raw sockets, hardware performance counters, or external network calls:

1. **Deterministic inputs over wall clocks.** Never call `Date.now()`, `time.sleep()`, `Thread.Sleep()`, or unseeded `Math.random()` inside challenge contracts. Inject clocks (`now`), cycle budgets (`maxCycles`), random generators (`random`), or ordered event streams so every test executes deterministically in milliseconds.
2. **Bounded execution.** CPU simulators, pipeline schedulers, cache simulators, GC tracers, and distributed cluster simulations must enforce explicit cycle/iteration limits (`maxCycles`, bounded message rounds) and report structured errors when limits are exceeded, staying well within browser test timeouts (4 s in Node.js/Python, 6 s per test in worker engines).
3. **Same contract, idiomatic names across all three languages.**
   - Node.js (`variants/node/`): TypeScript modules with camelCase functions/properties (`executeProgram(program, maxCycles)`), plain object literals, and `Error`. Uses lesson-root `challenge.md`, `hints.md`, and `approach.md` as defaults.
   - Python (`variants/python/`): snake_case functions/parameters (`execute_program(program, max_cycles)`), plain `dict` structures, standard library only, built-in exceptions (`ValueError`, `RuntimeError`) with the same error semantics, and `variants/python/{challenge.md,hints.md,approach.md}` overrides.
   - C# (`variants/csharp/`): PascalCase static or instance methods (`CpuSimulator.ExecuteProgram(...)`), `record` types for immutable data structures, `IReadOnlyList`/`IReadOnlyDictionary`, standard `ArgumentException`/`InvalidOperationException`, and `variants/csharp/{challenge.md,hints.md,approach.md}` overrides.
4. **Identical neutral tests** *(checked)* — every variant declares the exact same 3–6 test names in the exact same order, using plain English behavior descriptions without camelCase, snake_case, `throws`, or `raises`. Exactly one test per variant carries `// beginner mistake: <reason>` (Node.js/C#) or `# beginner mistake: <reason>` (Python) on the line immediately above it.
5. **Cross-language numeric consistency.** Explicit integer division, floor (`Math.floor` / `math.floor` / `Math.Floor`), explicit rounding (`MidpointRounding.AwayFromZero` in C# when half-up is specified), and explicit float tolerances (`toBeCloseTo`, `approx(..., abs=1e-9, rel=0)`, `Assert.Equal(expected, actual, 1e-9)`).
6. **Clean starters and solutions.** Every starter compiles/imports cleanly, marks gaps with `// TODO:` or `# TODO:`, and fails at least one test; every solution passes all tests. `challenge.md` starts with prose (no `#` heading); `hints.md` has 2–4 hints separated by `---`; `approach.md` lists numbered steps without pasting the full solution.

## Delivery plan (stacked PRs)

To stay well below the 300-changed-files review limit per PR, the 14 modules (160 lessons) are shipped in stacked pull requests while `TRACK_FLAGS['software-engineering']` stays `false`:

- **PR 1 (Milestone 1):** Track foundation (`track.json`, `01-cpu-and-execution/module.json`, `featureFlags.ts`, `tokens.css`, `trackGlyphs.ts`, `software-engineering.test.ts`, docs, and `CURRICULUM.md`) + Module 01 lessons `01`–`04`.
- **PR 2 (Milestone 2):** Module 01 lessons `05`–`09`, completing Module 01.
- **Subsequent milestones:** Modules `02` through `14` in batches of 1–2 modules per PR, flipping `TRACK_FLAGS['software-engineering'] = true` only in the final release PR after full verification and review.

## Curriculum (14 modules, 160 lessons)

| Module | Lessons | Focus |
| --- | --- | --- |
| `01-cpu-and-execution` | 9 (001–009) | CPU boot, binary/IEEE 754, fetch-decode-execute-writeback, pipelining, stalls/branch misprediction, OoO/speculation, SRAM vs DRAM, memory wall, registers |
| `02-cache-hierarchy-and-coherence` | 16 (010–025) | L1i/L1d, L2/L3, temporal/spatial locality, 64B cache lines, mapping, replacement, write policies, 3Cs, AMAT, false sharing, padding, MESI, memory barriers, prefetching, Phase 1 matrix profiler |
| `03-asymptotic-arrays-and-hash-tables` | 14 (026–039) | Big O, Omega/Theta, amortized analysis, contiguous arrays, dynamic array growth, linked lists, cache comparison, ring buffers, stacks, hash functions, chaining, open addressing/Robin Hood, load factor/rehash, Hash DoS |
| `04-trees-heaps-tries-and-probabilistic-structures` | 11 (040–050) | Binary heaps, priority queues, BST, AVL, Red-Black, AVL vs Red-Black, Tries, Radix/Patricia tries, Bloom filters, AoS vs SoA, Phase 2 Bloom + LRU cache |
| `05-compilers-runtimes-and-memory-management` | 20 (051–070) | Lexing/AST/semantics, IR & stack/register VMs, V8/CPython/CLR, tiered JIT & IC, deoptimization, AOT, process memory map, stack frames, stack overflow, heap fragmentation, GC roots, ref counting, mark-and-sweep, generational hypothesis, Gen0/1/2, STW P99 pauses, concurrent GC, managed leaks, dominators, Phase 3 leak detector |
| `06-os-kernel-concurrency-and-io` | 14 (071–084) | Ring 3/Ring 0, syscalls/context switch, processes/fork, kernel threads, mutex/semaphore/spinlock, deadlocks/Coffman, priority inversion, file descriptors/ulimit, blocking I/O, select/poll, epoll/kqueue, Reactor/Proactor, event loop/backpressure, coroutines |
| `07-networking-tcp-dns-and-http` | 11 (085–095) | OSI vs TCP/IP, IP/MTU, UDP, TCP handshake, sliding window, congestion control, FIN/TIME_WAIT, DNS caching, HTTP/1.1 HOL blocking, HTTP/2 multiplexing, HTTP/3 & QUIC |
| `08-distributed-systems-and-consensus` | 13 (096–108) | 8 fallacies, clock drift/NTP, Lamport clocks, version vectors, CAP, PACELC, weak consistency, linearizability, CFT vs BFT, quorums, Raft, Paxos, split-brain |
| `09-transactions-and-storage-engines` | 12 (109–120) | ACID internals, SQL isolation, concurrency anomalies, 2PL, OCC, MVCC, disk/NVMe & fsync, B-Tree/B+ Tree, LSM-Trees, WAL, MemTables/SSTables/compaction, Phase 5 quorum log |
| `10-spec-driven-engineering-and-requirements` | 7 (121–127) | AI code-gen paradox, SDD, invariants/pre/post-conditions, property-based testing, shrinking, requirements elicitation, traceability |
| `11-finops-slos-and-legacy-evolution` | 6 (128–133) | FinOps cloud cost anatomy, SLA/SLO/SLI math, error budgets, Strangler Fig, Branch by Abstraction, dark launching / shadow traffic |
| `12-security-devsecops-and-team-topologies` | 7 (134–140) | Defensive security mindset, STRIDE, Saltzer-Schroeder, BOLA/IDOR, DevSecOps SAST/DAST/SCA/SBOM, DORA metrics, Team Topologies & Conway's Law |
| `13-hyperscale-architecture-and-sre` | 13 (141–153) | Big Tech ownership, back-of-the-envelope math, mental latency table, QPS/bandwidth/storage sizing, consistent hashing, caching patterns, stampede/penetration/avalanche, rate limiting, load shedding, exponential backoff + jitter, bulkhead & circuit breaker, OpenTelemetry observability, 4 golden signals |
| `14-staff-execution-and-calibrated-challenges` | 7 (154–160) | 45-min system design framework, coding interviews/invariants, technical leadership/ambiguity, blameless post-mortem, L3 latency/SoA challenge, L4 partition-tolerant quorum challenge, L5 Sev-1 failover & FinOps capstone |
