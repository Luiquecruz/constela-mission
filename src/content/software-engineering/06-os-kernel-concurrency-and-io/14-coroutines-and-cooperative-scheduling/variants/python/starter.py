class CooperativeScheduler:
    def __init__(self, config: dict) -> None:
        raise NotImplementedError("TODO: implement CooperativeScheduler")

    def spawn(self, task_id: str, ops: list[dict]) -> None:
        raise NotImplementedError("TODO: implement spawn")

    def run_until_complete(self, max_ticks: int = 1000) -> dict:
        raise NotImplementedError("TODO: implement run_until_complete")
