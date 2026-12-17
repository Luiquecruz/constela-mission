from collections import deque


def _require_positive_int(value: int, name: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value <= 0:
        raise ValueError(f"{name} must be a positive integer")
    return value


class CooperativeScheduler:
    def __init__(self, config: dict) -> None:
        if not isinstance(config, dict):
            raise TypeError("config must be a dict")
        self._hog_warning_steps = _require_positive_int(
            config.get("hog_warning_steps"), "hog_warning_steps"
        )
        self._known_ids: set[str] = set()
        self._runnable: deque[dict] = deque()
        self._io_waiting: list[dict] = []
        self._total_tasks = 0
        self._completed_count = 0
        self._next_io_seq = 0

    def spawn(self, task_id: str, ops: list[dict]) -> None:
        if not isinstance(task_id, str) or len(task_id.strip()) == 0:
            raise ValueError("task_id must be a non-empty string")
        if task_id in self._known_ids:
            raise ValueError(f"duplicate task_id: {task_id}")
        if not isinstance(ops, list) or len(ops) == 0:
            raise ValueError("ops must be a non-empty list")

        validated_ops: list[dict] = []
        for op in ops:
            if not isinstance(op, dict):
                raise ValueError("operation must be a dict")
            op_type = op.get("type")
            if op_type == "COMPUTE":
                steps = _require_positive_int(op.get("steps"), "COMPUTE.steps")
                validated_ops.append({"type": "COMPUTE", "steps": steps})
            elif op_type == "AWAIT_IO":
                wait_ticks = _require_positive_int(op.get("wait_ticks"), "AWAIT_IO.wait_ticks")
                validated_ops.append({"type": "AWAIT_IO", "wait_ticks": wait_ticks})
            elif op_type == "YIELD":
                validated_ops.append({"type": "YIELD"})
            else:
                raise ValueError(f"unsupported op type: {op_type}")

        self._known_ids.add(task_id)
        self._total_tasks += 1
        self._runnable.append(
            {
                "task_id": task_id,
                "ops": validated_ops,
                "op_index": 0,
                "ready_at_tick": 0,
                "io_seq": 0,
            }
        )

    def run_until_complete(self, max_ticks: int = 1000) -> dict:
        limit = _require_positive_int(max_ticks, "max_ticks")
        ticks_elapsed = 0
        total_compute_steps = 0
        yield_count = 0
        io_suspensions = 0
        max_continuous = 0
        completed_order: list[str] = []
        hogging_tasks: list[str] = []
        hogged_set: set[str] = set()

        while self._completed_count < self._total_tasks:
            if ticks_elapsed >= limit:
                raise RuntimeError(f"max_ticks ({limit}) exceeded before all coroutines finished")

            if self._io_waiting:
                woken = [t for t in self._io_waiting if t["ready_at_tick"] <= ticks_elapsed]
                self._io_waiting = [
                    t for t in self._io_waiting if t["ready_at_tick"] > ticks_elapsed
                ]
                woken.sort(key=lambda t: (t["ready_at_tick"], t["io_seq"]))
                for t in woken:
                    if t["op_index"] >= len(t["ops"]):
                        self._completed_count += 1
                        completed_order.append(t["task_id"])
                    else:
                        self._runnable.append(t)

            while self._runnable:
                task = self._runnable.popleft()
                continuous = 0
                suspended_or_yielded = False

                while task["op_index"] < len(task["ops"]):
                    op = task["ops"][task["op_index"]]
                    if op["type"] == "COMPUTE":
                        steps = op["steps"]
                        total_compute_steps += steps
                        continuous += steps
                        if continuous > max_continuous:
                            max_continuous = continuous
                        if continuous > self._hog_warning_steps and task["task_id"] not in hogged_set:
                            hogged_set.add(task["task_id"])
                            hogging_tasks.append(task["task_id"])
                        task["op_index"] += 1
                    elif op["type"] == "YIELD":
                        yield_count += 1
                        task["op_index"] += 1
                        suspended_or_yielded = True
                        if task["op_index"] < len(task["ops"]):
                            self._runnable.append(task)
                        else:
                            self._completed_count += 1
                            completed_order.append(task["task_id"])
                        break
                    else:
                        io_suspensions += 1
                        task["op_index"] += 1
                        task["ready_at_tick"] = ticks_elapsed + op["wait_ticks"]
                        task["io_seq"] = self._next_io_seq
                        self._next_io_seq += 1
                        self._io_waiting.append(task)
                        suspended_or_yielded = True
                        break

                if not suspended_or_yielded and task["op_index"] >= len(task["ops"]):
                    self._completed_count += 1
                    completed_order.append(task["task_id"])

            ticks_elapsed += 1

        return {
            "ticks_elapsed": ticks_elapsed,
            "total_compute_steps": total_compute_steps,
            "yield_count": yield_count,
            "io_suspensions": io_suspensions,
            "completed_order": completed_order,
            "hogging_tasks": hogging_tasks,
            "max_continuous_compute_steps": max_continuous,
        }
