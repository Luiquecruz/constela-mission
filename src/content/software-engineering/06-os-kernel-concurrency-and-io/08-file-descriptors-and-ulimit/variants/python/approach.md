## Process FD Table vs. Open File Descriptions

Keeping two independent dictionaries mirrors POSIX semantics:

- `fd -> ofd_id` (`_fd_to_ofd`) models the calling process's private descriptor slots (`0, 1, 2, ...`).
- `ofd_id -> {path, kind, ref_count}` (`_ofds`) models the kernel-level Open File Descriptions.

Always validate limits and find the lowest free slot `< soft_limit` before mutating `ref_count`, guaranteeing strong exception safety if `dup()` hits `EMFILE`.

## `set_soft_limit` and Highest Existing FDs

Lowering `soft_limit` down to `3` while `fd 5` is open still leaves `fd 5` readable and closeable, while preventing any new `open()` or `dup()` until a slot `< soft_limit` opens up.
