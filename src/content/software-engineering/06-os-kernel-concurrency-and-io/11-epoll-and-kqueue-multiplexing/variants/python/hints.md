Store each registered FD in a dictionary entry holding `{"fd": fd, "trigger_mode": trigger_mode, "unread_bytes": 0, "edge_armed": False}`. Guard against `isinstance(val, bool)` for integer validations.

---

Wait eligibility is simply: `entry["unread_bytes"] > 0 and (entry["trigger_mode"] == "level" or entry["edge_armed"])`.

---

Sort eligible entries by `entry["fd"]`, slice `[:max_events]`, clear `edge_armed = False` ONLY for the returned `"edge"` items so overflow events stay ready on the next `wait` call.
