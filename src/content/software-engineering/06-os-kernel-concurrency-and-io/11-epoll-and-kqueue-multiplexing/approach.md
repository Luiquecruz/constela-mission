## Readiness State Machine

Each FD entry stores `unreadBytes` (non-negative integer) and `edgeArmed` (boolean):

- **`pushData(fd, bytes)`:** Appends bytes and sets `edgeArmed = true` (simulating a packet arrival interrupt adding an edge).
- **`wait(maxEvents)`:** Filters eligible FDs (`level`: `unreadBytes > 0`; `edge`: `unreadBytes > 0 && edgeArmed`), sorts ascending by `fd`, takes up to `maxEvents`, and clears `edgeArmed = false` on delivered `'edge'` FDs.
- **`read(fd, maxBytes)`:** Drains up to `maxBytes`; clears `edgeArmed = false` if `unreadBytes` hits `0`.

## Quantifying $O(K)$ vs. $O(N)$ Scans

Every `wait()` adds `delivered.length` to `totalReadyScans` (kernel ready list pops) versus `registeredCount` to `totalPollEquivalentScans` (what stateless `poll()` would inspect). Under sparse traffic across thousands of idle descriptors, `totalReadyScans` stays tiny relative to `totalPollEquivalentScans`.
