Enforce `owner == thread_id` inside `Mutex.unlock` and raise `ValueError` on non-owner or unowned unlock calls.

---

On `Mutex.unlock` and `CountingSemaphore.release`, pop only the oldest waiter (`popleft()`) rather than clearing multiple queued threads.

---

Reject `bool` values explicitly when checking integer/float bounds (`isinstance(v, bool)`).
