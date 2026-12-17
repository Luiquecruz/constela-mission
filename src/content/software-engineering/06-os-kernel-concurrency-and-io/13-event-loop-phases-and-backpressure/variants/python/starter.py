class EventLoopEngine:
    def __init__(self, config: dict) -> None:
        raise NotImplementedError("TODO: implement EventLoopEngine")

    def schedule_timer(self, callback_id: str, due_tick: int) -> None:
        raise NotImplementedError("TODO: implement schedule_timer")

    def enqueue_io(self, callback_id: str) -> None:
        raise NotImplementedError("TODO: implement enqueue_io")

    def enqueue_check(self, callback_id: str) -> None:
        raise NotImplementedError("TODO: implement enqueue_check")

    def enqueue_close(self, callback_id: str) -> None:
        raise NotImplementedError("TODO: implement enqueue_close")

    def enqueue_microtask(self, callback_id: str) -> None:
        raise NotImplementedError("TODO: implement enqueue_microtask")

    def write_stream(self, bytes_count: int) -> dict:
        raise NotImplementedError("TODO: implement write_stream")

    def consume_stream(self, bytes_count: int) -> dict:
        raise NotImplementedError("TODO: implement consume_stream")

    def run_tick(self, current_tick: int) -> dict:
        raise NotImplementedError("TODO: implement run_tick")
