Implement a stateful kernel I/O multiplexer simulator (`EpollSimulator`) modeling Linux `epoll_ctl` registration, interrupt-driven readiness, **Level-Triggered (LT)** vs. **Edge-Triggered (ET)** delivery, and the $O(K_{\text{ready}})$ vs. $O(N_{\text{registered}})$ scan savings over `poll()`.

Requirements:
- `register(fd, triggerMode = 'level')`: Register non-negative integer `fd` with `'level'` or `'edge'` mode (`unreadBytes = 0`, `edgeArmed = false`). Reject non-integer/negative `fd`, invalid `triggerMode`, or duplicate registration.
- `unregister(fd)`: Remove registered `fd`; reject if not registered.
- `pushData(fd, bytes)`: Validate registered `fd` and positive integer `bytes`. Increase `unreadBytes += bytes` and set `edgeArmed = true` (representing a new arrival edge).
- `read(fd, maxBytes)`: Validate registered `fd` and positive integer `maxBytes`. Drain `drainedBytes = min(unreadBytes, maxBytes)`, subtract from `unreadBytes`, and if `unreadBytes === 0`, clear `edgeArmed = false`. Return `{ drainedBytes, remainingBytes }`.
- `wait(maxEvents)`: Validate positive integer `maxEvents`. Select all currently wait-eligible FDs sorted ascending by `fd`:
  - `'level'`: eligible whenever `unreadBytes > 0`
  - `'edge'`: eligible whenever `unreadBytes > 0 && edgeArmed`
  Slice at most `maxEvents` events `{ fd, unreadBytes, triggerMode }`. Disarm `edgeArmed = false` on each delivered `'edge'` event (unreturned `'edge'` events beyond `maxEvents` keep `edgeArmed = true`). Update cumulative counters: `totalReadyScans += events.length` and `totalPollEquivalentScans += registeredCount`. Return the events array.
- `stats()`: Return `{ registeredCount, readyCount, totalReadyScans, totalPollEquivalentScans }`, where `readyCount` counts currently wait-eligible descriptors.
