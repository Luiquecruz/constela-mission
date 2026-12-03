Use `long` accumulators for `TotalBytes` and `bufferedBytes` so coalesced byte additions cannot overflow 32-bit integers.

---

Only emit a batched flush syscall when `bufferedBytes > 0`, returning `1.0` ratios when `requests.Count == 0`.

---

Use `double.IsFinite` to guard latency and copy cost configuration numbers.
