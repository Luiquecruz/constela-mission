Charge `L1HitNs` for every logical access (`Accesses * L1HitNs + LineTransfers * RamLatencyNs`), never only on `CoalescedHits`.

---

Use `long` arithmetic for element byte offsets (`(long)i * config.ArrayElementBytes`) so multiplication cannot overflow 32-bit `int`.

---

Return `SpeedupRatio = 1.0` cleanly when `ItemCount == 0` rather than dividing `0.0 / 0.0`.
