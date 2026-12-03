# Stop-the-World Pauses and P99 Tail Latency

Average service latency often hides catastrophic garbage collection behavior. If 99% of requests finish in `2 ms` while one major **Stop-the-World (STW)** mark-compact pause freezes the entire runtime for `450 ms` once per minute, median P50 sits gracefully at `2 ms`—while **P99 and P99.9 tail latency explode past `450 ms`** and fan-out callers fail violently.

You need: Generational Garbage Collectors: Gen 0, Gen 1, and Tenured.

## Why Stop-the-World Freezes All Application Threads

To trace mutable pointer graphs without chasing moving targets, a blocking STW collector brings every mutator thread to a compiled **safepoint** and freezes execution completely until marking, sweeping, and pointer compaction finish:

- **No Thread Responds During the Freeze:** Incoming TCP packets sit queued inside kernel socket buffers, active timers stall, and health-check heartbeats pause silently until all GC worker phases complete.
- **Unbounded Pause Scaling With Live Heap:** If an API node caches `8 GiB` of live in-memory dictionaries across Tenured space, a naive non-concurrent full STW sweep scales directly with live object count (`~100 ms–1,500 ms` per pause!).
- **Queuing Convoy Effect:** Even after threads resume from a `300 ms` freeze, dozens of queued backlog requests slam the worker simultaneously—stretching latency recovery far longer than the pause itself!

## Fan-Out Amplification and Retry Storms

In distributed fan-out architectures (**Tail at Scale**), a single gateway request fans out across 20 downstream backend shards concurrently, waiting for the slowest shard (`max`):

`P(all 20 fast) = (0.99)^20 = 81.8%`

Even when only **1%** of downstream shards suffer a `400 ms` STW GC pause at any instant, nearly **18% of every user request hits a degraded tail response**! Worse still, when gateway timeouts expire at `250 ms`, gateways fire aggressive retries right into paused shards—doubling allocation pressure upon resume and kicking off **retry storms and GC death spirals**.

## What breaks in production

Autoscaling worker pools configured strictly around average CPU or P50 latency run blind into major GC death spirals: under sustained allocation spikes, full Tenured STW sweeps freeze worker processes past Kubernetes `livenessProbe` and ZooKeeper/etcd lease timeouts, tricking cluster orchestrators into killing healthy busy pods and dumping remaining traffic onto overloaded survivors.

## Common mistakes

- Monitoring average (`mean`) or `P50` API latency instead of plotting `P99` / `P99.9` distributions alongside GC pause-duration histograms.
- Raising container heap RAM blindly (`4 GiB -> 16 GiB`) on a blocking STW collector, making occasional full collections 4× longer and pushing tail freezes past upstream timeouts.
- Coupling short synchronous RPC retry timeouts (`100 ms`) with multi-hundred-millisecond STW GC pauses without circuit breaking or jittered backoff.

## In practice

Measure `P99` and `P99.9` latency side-by-side with GC pause durations (`maxPauseMs`), cap live long-lived Tenured caches carefully or move oversized immutable datasets off-heap, stagger worker restarts so nodes never trigger coordinated major GCs simultaneously, and switch latency-critical microservices to concurrent/incremental collectors.

## Check yourself

1. If `99.5%` of API calls finish in `3 ms`, why does a `500 ms` STW pause every `20` seconds hammer a gateway calling 15 backend services in parallel?
2. Why does simply granting a blocking STW service a larger Tenured heap sometimes worsen worst-case P99.9 pause duration?
3. Explain the **queuing convoy effect** immediately after a `300 ms` runtime freeze ends.
