Store objects in `dict[str, dict]` with `gen`, `age`, `size_bytes`, and `outgoing: set[str]`, maintaining a `dict[str, set[str]]` remembered set across mutations and minor/major sweeps.
