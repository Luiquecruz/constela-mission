1. Validate `keys` (`list[str]`), `config` fields (`1..100_000`, `0 < max_load_factor <= 1`, `growth_factor > 1`), and `load_factor` in `[0, 1)`.
2. Iterate `keys` deduplicating with a `set`, running the `while` rehash resize loop when inserting new keys past threshold.
3. Return snake_case summary metrics and analytical Knuth probe expectations.
