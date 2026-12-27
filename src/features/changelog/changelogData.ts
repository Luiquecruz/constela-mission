export interface ChangelogFeatureUpdate {
  id: string;
  tag: 'new';
  title: string;
  label: string;
  summary: string;
  highlights: readonly string[];
}

export interface ChangelogModuleEntry {
  moduleNumber: string;
  title: string;
  waypoints: number;
  summary: string;
}

export interface ChangelogRelease {
  id: string;
  trackTitle: string;
  status: 'wip' | 'released';
  headline: string;
  progressLabel: string;
  upNext: {
    moduleNumber: string;
    title: string;
    summary: string;
  };
  modules: ChangelogModuleEntry[];
}

/**
 * Platform-level feature announcements shown at the top of the What's New dialog.
 */
export const CHANGELOG_FEATURES: readonly ChangelogFeatureUpdate[] = [
  {
    id: 'save-restore-progress',
    tag: 'new',
    title: 'Save & restore progress across devices',
    label: 'Platform update',
    summary:
      'Use the floppy-disk icon in the top bar to export your completed challenges, quizzes, and saved solutions as a lightweight .constela backup and restore them on any device — 100% local in your browser with no account required.',
    highlights: [
      'Compressed .constela backups with SHA-256 integrity verification (also accepts plain .json).',
      'Choose Merge (completed solutions beat incomplete drafts) or Replace with a per-mission preview.',
      'Live workspace sync updates open editors and quizzes immediately without reloading.',
    ],
  },
];

/**
 * Curated product updates and gradual module rollout entries shown in the What's New dialog.
 */
export const CHANGELOG_RELEASES: readonly ChangelogRelease[] = [
  {
    id: 'software-engineering',
    trackTitle: 'Software Engineering',
    status: 'wip',
    headline: 'Released gradually by stage — polyglot challenges in Node.js, Python, and C#.',
    progressLabel: '6 of 14 stages live · 84 of 160 waypoints',
    upNext: {
      moduleNumber: '07',
      title: 'Networking, TCP, DNS, and HTTP',
      summary: 'OSI vs. TCP/IP, IP/MTU fragmentation, UDP, TCP handshake, flow and congestion control, FIN/TIME_WAIT, DNS caching, HTTP/1.1 head-of-line blocking, HTTP/2 multiplexing, and HTTP/3 over QUIC.',
    },
    modules: [
      {
        moduleNumber: '06',
        title: 'OS Kernel, Threads, Synchronization, and Multiplexed I/O',
        waypoints: 14,
        summary: 'Privilege rings, syscalls, processes, kernel threads, locks, deadlock prevention, file descriptors, epoll/kqueue multiplexing, event loops, backpressure, and coroutines.',
      },
      {
        moduleNumber: '05',
        title: 'Compilers, Runtimes, Stack/Heap, and Garbage Collection',
        waypoints: 20,
        summary: 'Lexing, AST, IR, V8/CPython/CLR runtimes, tiered JIT and AOT compilation, stack frames, heap allocation, tracing/generational/concurrent GC, and heap leak detection.',
      },
      {
        moduleNumber: '04',
        title: 'Heaps, Balanced Trees, Tries, and Probabilistic Structures',
        waypoints: 11,
        summary: 'Array-backed binary heaps, priority queues, AVL and Red-Black trees, prefix and radix tries, Bloom filters, AoS vs. SoA layouts, and a Bloom + LRU cache capstone.',
      },
      {
        moduleNumber: '03',
        title: 'Asymptotic Complexity, Contiguous Arrays, and Hash Tables',
        waypoints: 14,
        summary: 'Big O/Omega/Theta bounds, amortized dynamic arrays, contiguous memory vs. pointer chasing, ring buffers, stacks, hash functions, Robin Hood hashing, rehashing, and Hash DoS.',
      },
      {
        moduleNumber: '02',
        title: 'Cache Hierarchy, Locality, and Multicore Coherence',
        waypoints: 16,
        summary: 'L1/L2/L3 caches, temporal and spatial locality, 64-byte cache lines, associativity, replacement and write policies, AMAT, false sharing, MESI coherence, memory barriers, and a matrix traversal profiler.',
      },
      {
        moduleNumber: '01',
        title: 'CPU Architecture and Physical Execution',
        waypoints: 9,
        summary: 'Boot microcode, binary and IEEE 754 floating-point, fetch-decode-execute-writeback, instruction pipelining, branch misprediction, out-of-order execution, SRAM vs. DRAM, the memory wall, and registers.',
      },
    ],
  },
];
