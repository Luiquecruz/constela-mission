Implement `HeapAllocator` in Python simulating aligned dynamic allocation, placement policies, and bidirectional free-block coalescing:

- **`__init__(self, total_bytes: int, alignment_bytes: int = 8, strategy: str = "first-fit")`**:
  - Reject booleans; validate `alignment_bytes` power of two (`8..64`), `total_bytes` divisible by `alignment_bytes` (`alignment_bytes..100_000_000`), and `strategy` in `{"first-fit", "best-fit"}`.
  - Initialize free list with `[offset=0, size=total_bytes]`.
- **`malloc(self, requested_bytes: int) -> dict`**:
  - Validate integer `1 <= requested_bytes <= 100_000_000`. Compute `allocated_size = ((requested_bytes + alignment_bytes - 1) // alignment_bytes) * alignment_bytes` and `internal_waste = allocated_size - requested_bytes`.
  - Choose lowest-offset block under `"first-fit"` or smallest adequate block (lowest-offset tie-break) under `"best-fit"`.
  - Return `{"allocated": False, "block_id": None, "offset": None, "allocated_size": 0, "internal_waste": 0}` if no free block fits; otherwise return `{"allocated": True, "block_id", "offset", "allocated_size", "internal_waste"}` with sequential `block_id` starting at `1`.
- **`free(self, block_id: int) -> None`**:
  - Raise `ValueError` on unknown or double-freed `block_id`; reinsert block sorted by `offset` and coalesce adjacent left and right neighbors.
- **`stats(self) -> dict`**:
  - Return `{"total_bytes", "used_bytes", "free_bytes", "live_blocks", "free_block_count", "largest_free_block", "internal_fragmentation_bytes", "external_fragmentation_ratio"}` (`0.0` when `free_bytes == 0`, else `1.0 - largest_free_block / free_bytes`).
