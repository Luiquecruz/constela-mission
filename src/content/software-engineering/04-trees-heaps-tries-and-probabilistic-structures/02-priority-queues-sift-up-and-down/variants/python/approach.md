1. Store `(priority, seq, item_id)` tuples inside a flat backing list with a monotonic `_next_seq` counter.
2. Implement `push` (`_sift_up` returning swap count), `pop` (extract root, promote tail, `_sift_down` comparing smaller of both children), `peek`, and size properties.
3. Build `schedule_top_k` using `MinPriorityQueue` with full validation.
