Check `this.owner !== threadId` strictly inside `Mutex.unlock` so non-owners cannot silently clear or steal the lock.

---

On `Mutex.unlock` and `CountingSemaphore.release`, wake ONLY the front FIFO waiter (`shift()`) rather than emptying the whole queue.

---

Return shallow copies (`[...this.waiters]`) in `state()` so external mutations cannot corrupt queue invariants.
