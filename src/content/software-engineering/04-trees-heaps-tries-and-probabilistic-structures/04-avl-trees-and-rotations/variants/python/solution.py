class _AvlNode:
    __slots__ = ("key", "height", "left", "right")

    def __init__(self, key: int) -> None:
        self.key = key
        self.height = 1
        self.left: _AvlNode | None = None
        self.right: _AvlNode | None = None


def _height_of(node: _AvlNode | None) -> int:
    return 0 if node is None else node.height


def _update_height(node: _AvlNode) -> None:
    node.height = 1 + max(_height_of(node.left), _height_of(node.right))


def _balance_of(node: _AvlNode) -> int:
    return _height_of(node.left) - _height_of(node.right)


def _rotate_right(y: _AvlNode) -> _AvlNode:
    x = y.left
    assert x is not None
    y.left = x.right
    x.right = y
    _update_height(y)
    _update_height(x)
    return x


def _rotate_left(x: _AvlNode) -> _AvlNode:
    y = x.right
    assert y is not None
    x.right = y.left
    y.left = x
    _update_height(x)
    _update_height(y)
    return y


def _validate_key(key: int) -> int:
    if isinstance(key, bool) or not isinstance(key, int):
        raise ValueError("key must be an int")
    return key


class AvlTree:
    def __init__(self) -> None:
        self._root: _AvlNode | None = None
        self._size = 0

    @property
    def size(self) -> int:
        return self._size

    def insert(self, key: int) -> dict[str, bool | list[str]]:
        k = _validate_key(key)
        rotations: list[str] = []
        self._root, inserted = self._insert_node(self._root, k, rotations)
        if inserted:
            self._size += 1
        return {"inserted": inserted, "rotations": rotations}

    def _insert_node(
        self,
        node: _AvlNode | None,
        key: int,
        rotations: list[str],
    ) -> tuple[_AvlNode, bool]:
        if node is None:
            return _AvlNode(key), True
        if key < node.key:
            node.left, inserted = self._insert_node(node.left, key, rotations)
        elif key > node.key:
            node.right, inserted = self._insert_node(node.right, key, rotations)
        else:
            return node, False

        _update_height(node)
        balance = _balance_of(node)

        if balance > 1 and node.left is not None and key < node.left.key:
            rotations.append("right")
            return _rotate_right(node), inserted
        if balance < -1 and node.right is not None and key > node.right.key:
            rotations.append("left")
            return _rotate_left(node), inserted
        if balance > 1 and node.left is not None and key > node.left.key:
            node.left = _rotate_left(node.left)
            rotations.extend(["left", "right"])
            return _rotate_right(node), inserted
        if balance < -1 and node.right is not None and key < node.right.key:
            node.right = _rotate_right(node.right)
            rotations.extend(["right", "left"])
            return _rotate_left(node), inserted

        return node, inserted

    def contains(self, key: int) -> bool:
        k = _validate_key(key)
        cur = self._root
        while cur is not None:
            if k < cur.key:
                cur = cur.left
            elif k > cur.key:
                cur = cur.right
            else:
                return True
        return False

    def in_order(self) -> list[int]:
        out: list[int] = []

        def visit(node: _AvlNode | None) -> None:
            if node is None:
                return
            visit(node.left)
            out.append(node.key)
            visit(node.right)

        visit(self._root)
        return out

    def height(self) -> int:
        return _height_of(self._root)

    def is_balanced(self) -> bool:
        def check(node: _AvlNode | None) -> bool:
            if node is None:
                return True
            if abs(_balance_of(node)) > 1:
                return False
            return check(node.left) and check(node.right)

        return check(self._root)
