# Contiguous Stacks for Parsers and Undo Logs

Among all fundamental data structures, the **LIFO stack** (Last-In, First-Out) aligns closest with CPU hardware: push appends cleanly to the tail of a contiguous array and pop decrements a top index by one, keeping top-of-stack entries hot in L1d cache. Beyond call frames, contiguous stacks drive structural parsers and dual-stack undo/redo engines.

You need: Circular Queues and Ring Buffers.

## Contiguous Stack Discipline in Delimiter Parsing

When validating nested tokens (`()`, `[]`, `{}`), a parser scans left to right using one open-bracket stack:

- Opening symbols push onto the top of the stack, updating `maxDepth`.
- Closing symbols pop the top opening symbol and verify a matching pair (`(` with `)`, `[` with `]`, `{` with `}`). An empty pop or mismatched opener fails immediately at the offending character index `errorIndex`.
- Reaching end-of-input with unclosed frames remaining on the stack fails cleanly at `source.length` (the missing closer position).

Because every push and pop touches only the stack top in contiguous storage, structural JSON, HTML, and expression validators sustain high throughput with minimal memory footprint.

## Dual-Stack Undo/Redo History and Bounded Eviction

Editors, schema migrators, and workflow builders model reversible actions with two stacks (`undoStack` and `redoStack`):

- **`apply(label)`:** Pushes the command onto `undoStack` (evicting the oldest bottom entry when depth exceeds `maxDepth`) and **immediately clears `redoStack`**. Once execution diverges onto a new branch after an `undo`, stale future redo frames from the abandoned timeline are invalid and must vanish.
- **`undo`:** Pops the newest command from `undoStack` and pushes it onto `redoStack` (no-op if empty).
- **`redo`:** Pops the newest reverted command from `redoStack` and pushes it back onto `undoStack` (no-op if empty).

## What breaks in production

Rich-text editors, financial ledger adjustments, and visual workflow canvases frequently corrupt state or exhaust browser tab memory in two ways: either forgetting to purge the redo branch after an `apply`, allowing users to "redo" incompatible mutations from a discarded timeline, or leaving `undoStack` unbounded across long editing sessions until snapshot payloads cause container OOM crashes.

## Common mistakes

- Leaving old entries inside `redoStack` when a new `apply` command executes after an `undo`, corrupting linear history with conflicting futures.
- Returning `valid: true` from a delimiter parser when opening brackets remain unclosed at end-of-input instead of flagging `errorIndex = source.length`.
- Allowing an unbounded undo stack to grow indefinitely instead of evicting the oldest bottom record once `maxDepth` is reached.

## In practice

Back sequential parser stacks with pre-sized or contiguous growable arrays, enforce explicit `maxDepth` caps to protect against deeply nested adversarial inputs, and always clear the redo stack atomically inside every new mutation handler.

## Check yourself

1. Why must executing a new `apply` operation after one or more `undo` steps clear `redoStack` completely?
2. What distinguishes a mismatched closer at index `i` from an unclosed opener discovered at end-of-input?
3. Why does pushing and popping at the tail of a contiguous array scale far better for stacks than inserting at index `0`?
