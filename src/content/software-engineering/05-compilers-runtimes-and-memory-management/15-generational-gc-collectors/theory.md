# Generational Garbage Collectors: Gen 0, Gen 1, and Tenured

Production generational collectors partition heap objects into numbered **generations**—typically **Gen 0** (fresh Eden nursery allocations), **Gen 1** (young survivors acting as a buffer before tenuring), and **Gen 2** (long-lived **Tenured/Old** space). Running fast **minor collections** frequently over young generations keeps pauses short while deferring full **major collections** over Tenured objects.

You need: The Generational Hypothesis: Infant Mortality in Heaps.

## Minor Collections and Age Promotion

New allocations always enter **Gen 0** at `age = 0`. Every minor collection (`minorCollect`) marks and collects **only Gen 0 and Gen 1 objects**, leaving Gen 2 completely untouched:

1. Mark reachable young objects starting from active young roots *and* remembered cross-generation references.
2. Sweep unmarked young garbage immediately, leaving Gen 2 unvisited garbage temporarily intact until a full major collection runs.
3. Increment `age` on each surviving young object. Once `age >= promotionAge`, promote it into **Gen 2**; otherwise keep it in **Gen 1** to give temporary multi-tick buffers one more chance to die cleanly before tenuring.

## Write Barriers and the Remembered Set

Because minor collections deliberately skip scanning massive Gen 2 heaps, an old Tenured cache object `cache -> session` (`gen 2 -> gen 0`) creates a hazard: if stack roots later drop `session`, only `cache` points to `session`. Ignoring `cache`'s edge during minor GC would reclaim a live object!

Collectors solve this with a **write barrier** executed on pointer assignment (`addReference(from, to)`): whenever a **Gen 2** object stores a pointer to a **young (`gen < 2`)** target, the runtime records `(from, to)` in a compact **remembered set** (or card table byte). During `minorCollect`, remembered edges act directly as young pseudo-roots—keeping `session` alive cleanly without scanning unrelated gigabytes of Gen 2 caches. Similarly, when a young parent promotes into Gen 2 while still referencing a younger child, that edge enters the remembered set automatically!

## What breaks in production

Misconfigured runtimes or disabled write-barrier card marking silently corrupt live state by collecting young buffers still referenced by Gen 2 pools—while excessive mutations into old arrays (`oldCache[i] = newObj`) flood card tables and force minor collections to scan huge remembered sets, eroding minor pause guarantees until full major stop-the-world sweeps stall tail latency completely.

## Common mistakes

- Omitting remembered-set old-to-young roots during minor collections, causing live young children held solely by Tenured Gen 2 parents to vanish prematurely and corrupt live program state.
- Allowing `minorCollect()` to scan or sweep unrooted Gen 2 objects instead of reserving expensive Tenured reclamation strictly for full `majorCollect()` runs.
- Forgetting to refresh remembered-set entries whenever a surviving young object holding younger children gets promoted into Gen 2 after reaching `promotionAge`.

## In practice

Monitor **Gen 0 / Gen 1 / Gen 2 collection counts** and **allocation promotion rate** separately in telemetry: healthy services show frequent tiny Gen 0 cycles, modest Gen 1 survival, nearly zero Gen 2 collections per minute, and bounded remembered-set sizes free of continuous tenured-cache mutation storms.

## Check yourself

1. Why does mutating a Gen 2 object to hold a reference to a Gen 0 buffer require recording an entry in the **remembered set**?
2. Why does a dead Gen 2 object remain uncollected after `minorCollect()` runs, and which operation eventually reclaims it?
3. When a Gen 1 object pointing to a fresh Gen 0 child promotes into Gen 2, what must happen to that edge?
