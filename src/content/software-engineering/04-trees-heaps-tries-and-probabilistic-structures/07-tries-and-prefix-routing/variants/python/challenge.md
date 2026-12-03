Implement a character-indexed `PrefixTrie` class mapping non-empty strings to string values in Python:

- Properties `size: int` and `node_count: int` (`1` when empty).
- `insert(word: str, value: str) -> None`: rejects non-`str` / empty `word` and non-`str` `value`; upserts without growing `size`.
- `search(word: str) -> dict` returning `{"found": bool, "value": str | None}` (true only when terminal).
- `starts_with(prefix: str) -> bool` (false when empty).
- `autocomplete(prefix: str, limit: int = 10) -> list[str]` returning up to `limit` ordinal-sorted keys (`bool` rejected on `limit`).
- `delete(word: str) -> bool` clearing terminal state and pruning empty non-terminal branches up toward root.
