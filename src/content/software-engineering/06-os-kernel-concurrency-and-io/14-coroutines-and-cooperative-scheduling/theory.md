# Green Concurrency: Coroutines and Cooperative Scheduling

To run **hundreds of thousands** of logical tasks simultaneously without hitting the OS thread memory wall (8 MiB C stacks, kernel `task_struct` churn), runtimes such as **Go (goroutines)**, **Rust (`async/await` + Tokio)**, **Python (`asyncio`)**, **C# (`async/await` Tasks)**, and **Erlang/Elixir** run lightweight **user-space coroutines** multiplexed onto a tiny pool of $M$ OS worker threads (**M:N scheduling**). Because coroutines yield **cooperatively** rather than relying on kernel timer interrupts, one CPU-bound loop without an `await` or yield point can starve an entire runtime!

You need: Event Loop Phases, Microtask Starvation, and Backpressure and Stop-the-World Pauses and P99 Tail Latency.

## Stackful vs. Stackless Coroutines and M:N Multiplexing

```
M:N Runtime Multiplexing:
  [Coro 1] [Coro 2] [Coro 3] ... [Coro 100,000]   (kilobyte frames/state machines)
         \     |     /                /
       User-Space Work-Stealing / Cooperative Scheduler
               |           |
           [OS Thread 1] [OS Thread 2]   (<= N CPU cores running epoll/kqueue)
```

User-space lightweight tasks take two primary implementation strategies:

- **Stackless State Machines (`async/await` in Rust, C#, JS, Python):** The compiler lowers each `async` function into a compact heap or inline struct holding only live local variables across `await` suspension points (`state = 0, 1, 2...`). Memory overhead shrinks from megabytes down to **tens or hundreds of bytes**! Returning control at `.await` executes in nanoseconds purely in Ring 3 without touching the OS kernel.
- **Stackful Coroutines (Goroutines, JVM Virtual Threads):** Allocate tiny resizable or segmented user-space call stacks (starting around **2–8 KiB** in Go), growing dynamically when deep helper calls occur while letting synchronous-looking functions suspend across any nested helper frame.

## Cooperative Execution vs. CPU Hogging

Unlike Linux CFS—which forcibly preempts CPU-hungry threads when hardware timer ticks expire—a purely **cooperative scheduler** runs whichever coroutine sits on top of the executor **until that coroutine voluntarily yields** (hits `await` I/O or explicit `yield`) or finishes!

- **Suspension on I/O (`AWAIT_IO`):** The coroutine stores its resumption continuation and parks on the event loop until `epoll` / timer wakes it, instantly letting another runnable coroutine take the OS thread.
- **Explicit cooperative yield (`YIELD`):** Yields the current execution slice cleanly to the back of the runnable queue so peer tasks advance fairly.
- **Cooperative CPU starvation (task hogging):** Running tight image resizing, bcrypt hashing, decompression, or nested synchronous loops across multiple consecutive compute steps without yielding stalls **every other coroutine multiplexed onto that worker thread**, spiking P99 tail latency across healthy fast health checks! (Go solved this in Go 1.14 via signal-based asynchronous preemption, whereas single-threaded `asyncio`/Node/Tokio executors remain strictly cooperative!)

## What breaks in production

Executing a single synchronous `zlib.decompress`, regex backtracking loop, or synchronous database driver inside a Python `asyncio` coroutine or Rust Tokio async worker blocks the entire OS thread carrier—causing Kubernetes readiness probes, WebSocket pings, and downstream RPC deadlines running on hundreds of unrelated coroutines sharing that thread to time out simultaneously!

## Common mistakes

- Calling blocking OS syscalls (`time.sleep`, synchronous `requests.get`, blocking file locks) or unbounded pure-CPU loops directly inside an `async` coroutine instead of offloading to a dedicated worker pool (`asyncio.to_thread`, `tokio::task::spawn_blocking`, `Task.Run`).
- Spawning millions of unthrottled coroutines concurrently (`Promise.all` / unbounded `Task.WhenAll`) without a semaphore or bounded queue, saturating memory and file descriptors instantaneously.
- Expecting consecutive compute instructions without an `await` or explicit `yield` point to be time-sliced automatically in cooperative `async` runtimes.

## In practice

Always insert explicit offload boundaries (`spawn_blocking` / `to_thread` / `worker_threads`) around synchronous or CPU-intensive blocks (>1–2 ms) inside cooperative executors, measure executor poll/schedule stalls with runtime metrics (such as Tokio task poll duration or Node `monitorEventLoopDelay`), and review [Python asyncio tasks](https://docs.python.org/3/library/asyncio-task.html) alongside [.NET asynchronous Task model](https://learn.microsoft.com/en-us/dotnet/csharp/asynchronous-programming/).

## Check yourself

1. Why does a stackless `async/await` state machine use orders of magnitude less memory than a POSIX `pthread`?
2. Trace what happens to 500 latency-sensitive RPC coroutines multiplexed onto one Tokio or `asyncio` worker thread when one coroutine executes `200 ms` of synchronous compression without `await`.
3. How does Go's runtime handle long compute loops differently from Python `asyncio` or JavaScript async functions?
