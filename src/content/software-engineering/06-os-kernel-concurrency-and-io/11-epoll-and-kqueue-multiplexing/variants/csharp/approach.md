## Level vs. Edge Readiness Tracking

Storing `UnreadBytes` and `EdgeArmed` inside each `FdEntry` cleanly separates data availability from edge notification state:

1. `PushData` increments `UnreadBytes` and marks `EdgeArmed = true`.
2. `Wait(maxEvents)` filters eligible entries (`UnreadBytes > 0` and `(TriggerMode == "level" || EdgeArmed)`), sorts by `Fd`, pops up to `maxEvents`, and clears `EdgeArmed` on delivered `"edge"` descriptors.
3. `Read(fd, maxBytes)` consumes buffered bytes and clears `EdgeArmed` only when `UnreadBytes == 0`, modeling why partial reads in edge-triggered mode wait silently until new `PushData` arrives.
