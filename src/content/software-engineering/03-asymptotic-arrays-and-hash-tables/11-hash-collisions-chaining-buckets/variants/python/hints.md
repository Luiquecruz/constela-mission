Scan the bucket chain on `set(key, value)` so existing keys overwrite their values in place instead of appending duplicate tuples.

---

Use a lazy `dict[int, list[tuple[str, str]]]` so creating a table with large `bucket_count` does not allocate `bucket_count` empty lists upfront.

---

Delete empty bucket lists on `delete` so `non_empty_buckets` stays exact.
