Implement `CallStackMachine` in Python to simulate downward-growing call stack frames, pointer linkage, alignment padding, and overflow safety:

- **`__init__(self, stack_top_address: int, max_bytes: int, alignment_bytes: int = 16)`**:
  - Reject booleans; validate `alignment_bytes` is a power of two between `8` and `64`, `16 <= max_bytes <= 100_000_000`, and `stack_top_address >= max_bytes`.
  - Initialize `stack_pointer = stack_top_address`, `frame_pointer = stack_top_address`, `used_bytes = 0`, `peak_used_bytes = 0`, `peak_depth = 0`.
- **`push_frame(self, function_name: str, locals_bytes: int, return_address: int) -> dict`**:
  - Reject non-empty check failure on `function_name`, booleans, negative `locals_bytes`/`return_address`, or `locals_bytes > max_bytes`.
  - Compute `frame_size_bytes = math.ceil((16 + locals_bytes) / alignment_bytes) * alignment_bytes`.
  - If `used_bytes + frame_size_bytes > max_bytes`, raise `ValueError` without mutating any stack state.
  - Record `{"function_name", "locals_bytes", "return_address", "frame_size_bytes", "saved_fp", "frame_pointer", "stack_pointer"}` (`frame_pointer = sp - 16`, `stack_pointer = sp - frame_size_bytes`).
- **`pop_frame(self) -> dict`**: raise `ValueError` on empty stack; pop frame and restore `sp` and `fp`.
- **`snapshot(self) -> dict`**: return `{"stack_pointer", "frame_pointer", "depth", "used_bytes", "peak_used_bytes", "peak_depth", "frames"}`.
