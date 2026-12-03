Track `self._fd_to_ofd: dict[int, int]` and `self._ofds: dict[int, dict]` separately. In Python, guard against `isinstance(val, bool)` whenever checking integer parameters because `bool` subclasses `int`.

---

A simple helper `_find_lowest_free_fd()` iterates `for fd in range(self._soft_limit): if fd not in self._fd_to_ofd: return fd`. Return `None` when every slot below `soft_limit` is occupied.

---

On `dup(old_fd)`, locate the `ofd_id` from `self._fd_to_ofd`, check `_find_lowest_free_fd()` **before** incrementing `refCount` so an `EMFILE` failure leaves state unmodified!
