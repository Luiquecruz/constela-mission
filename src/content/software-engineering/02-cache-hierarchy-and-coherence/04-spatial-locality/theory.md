# Spatial Locality and Contiguous Memory

Even when a program touches each piece of data only once, hardware caches still deliver massive speedups when accesses move across adjacent memory addresses. **Spatial locality** means that accessing one byte makes nearby bytes likely to be accessed next, allowing a single cache-line fetch to serve many sequential reads for free.

You need: Temporal Locality in Practice.

## Amortizing Cache Transfers Across Neighbors

CPUs never fetch a single integer or boolean from DRAM; memory subsystems transfer entire fixed-width blocks (typically 64 bytes on mainstream servers). When a loop reads 4-byte integers sequentially from a contiguous array, the first element misses and fetches a 64-byte block containing 16 consecutive elements. The next 15 reads hit inside L1d immediately, amortizing one ~100 ns DRAM round-trip across 16 operations.

By contrast, pointer-heavy structures—such as linked lists, boxed object arrays, or tree nodes scattered by an allocator—break spatial locality. Each dereference jumps to a distant heap address, pulling 64 bytes only to inspect 8 or 16 useful bytes while wasting the remaining cache capacity.

## Hot/Cold Splitting and Contiguous Layouts

In production records, objects often combine a few hot fields checked on every scan (such as `id`, `status`, and `priceCents`) with bulky cold fields touched rarely (such as `description`, `auditHistory`, or `rawPayload`). Keeping hot and cold fields together bloats each record so fewer hot items fit per 64-byte cache line.

**Hot/cold field splitting** moves cold fields into a parallel slice or secondary structure while keeping hot fields tightly packed in a contiguous array. This density lets sequential loops scan far more active keys per line transfer and leaves precious L1/L2 space available for hot metadata.

## What breaks in production

An in-memory search filter or telemetry aggregator storing arrays of references to heap-allocated objects looks fast in small unit tests while objects happen to be allocated sequentially. After hours of production uptime, allocator fragmentation scatters new objects across distant pages. Pointer-chasing loops suddenly drop from L1/L2 hit rates above 95% down to constant DRAM stalls, doubling tail latency under load.

## Common mistakes

- Judging memory efficiency solely by asymptotic Big-O operation counts while ignoring how scattered pointer indirection destroys spatial locality and multiplies DRAM line transfers.
- Packing large cold strings or optional audit metadata inline inside hot structs scanned in tight loops, shrinking the number of active records per cache line.
- Traversing 2D arrays column-by-column in row-major runtimes, jumping by entire row widths instead of stepping cleanly through adjacent memory addresses.

## In practice

Prefer contiguous arrays, flat typed buffers, and compact hot structs for data scanned on critical paths. Separate large optional payloads or diagnostic strings behind an index into a cold table so tight scans pull only hot fields into L1d.

## Check yourself

1. If a 64-byte cache line holds 16 contiguous 4-byte integers, how many misses occur during a cold sequential scan of 64 elements?
2. Why does heap fragmentation hurt pointer-linked structures far more than contiguous flat arrays?
3. How does hot/cold field splitting improve effective cache capacity?
