class AvlTree:
    @property
    def size(self) -> int:
        return 0

    def insert(self, key: int) -> dict[str, bool | list[str]]:
        # TODO: validate int key, insert, rebalance LL/RR/LR/RL, return inserted and rotations
        return {"inserted": False, "rotations": []}

    def contains(self, key: int) -> bool:
        # TODO: search BST for key
        return False

    def in_order(self) -> list[int]:
        # TODO: return sorted keys
        return []

    def height(self) -> int:
        # TODO: return root height (0 if empty)
        return 0

    def is_balanced(self) -> bool:
        # TODO: verify |left_height - right_height| <= 1 for every node
        return True
