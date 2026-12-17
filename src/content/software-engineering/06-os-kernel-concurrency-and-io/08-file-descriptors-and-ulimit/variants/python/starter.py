class FileDescriptorTable:
    def __init__(self, soft_limit: int, hard_limit: int) -> None:
        raise NotImplementedError("TODO: implement FileDescriptorTable")

    def open(self, path: str, kind: str = "file") -> int:
        raise NotImplementedError("TODO: implement open")

    def dup(self, old_fd: int) -> int:
        raise NotImplementedError("TODO: implement dup")

    def close(self, fd: int) -> dict:
        raise NotImplementedError("TODO: implement close")

    def set_soft_limit(self, new_limit: int) -> None:
        raise NotImplementedError("TODO: implement set_soft_limit")

    def stats(self) -> dict:
        raise NotImplementedError("TODO: implement stats")
