Check `bufferedBytes > 0` before flushing when encountering `forcesContextSwitch`, exceeding `batchBufferBytes`/`maxPendingOps`, or reaching the end of the request array so empty flushes never add phantom syscalls.

---

Return `syscallReductionRatio = 1` and `latencySpeedupRatio = 1` cleanly when `requests.length === 0`.

---

Account for a single oversized non-blocking request (`req.bytes >= batchBufferBytes`) cleanly by flushing any non-empty prior batch, accumulating it, and immediately flushing it in the post-add check.
