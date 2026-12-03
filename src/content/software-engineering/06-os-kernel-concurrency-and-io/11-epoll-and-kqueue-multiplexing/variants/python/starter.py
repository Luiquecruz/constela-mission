class EpollSimulator:
    def __init__(self) -> None:
        pass

    def register(self, fd: int, trigger_mode: str = "level") -> None:
        raise NotImplementedError("TODO: implement register")

    def unregister(self, fd: int) -> None:
        raise NotImplementedError("TODO: implement unregister")

    def push_data(self, fd: int, bytes_count: int) -> None:
        raise NotImplementedError("TODO: implement push_data")

    def read(self, fd: int, max_bytes: int) -> dict:
        raise NotImplementedError("TODO: implement read")

    def wait(self, max_events: int) -> list[dict]:
        raise NotImplementedError("TODO: implement wait")

    def stats(self) -> dict:
        raise NotImplementedError("TODO: implement stats")
