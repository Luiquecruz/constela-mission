class _RadixNode:
    __slots__ = ("label", "children", "is_terminal", "value")

    def __init__(self, label: str, is_terminal: bool = False, value: str | None = None) -> None:
        self.label = label
        self.children: dict[str, _RadixNode] = {}
        self.is_terminal = is_terminal
        self.value = value


def _common_prefix_len(a: str, b: str) -> int:
    limit = min(len(a), len(b))
    idx = 0
    while idx < limit and a[idx] == b[idx]:
        idx += 1
    return idx


class RadixTree:
    def __init__(self) -> None:
        self._root = _RadixNode("")
        self._size = 0
        self._node_count = 1

    def insert(self, key: str, value: str) -> None:
        if not isinstance(key, str) or len(key) == 0:
            raise ValueError("key must be a non-empty str")
        if not isinstance(value, str):
            raise ValueError("value must be a str")

        cur = self._root
        remaining = key

        while remaining:
            edge = cur.children.get(remaining[0])
            if edge is None:
                cur.children[remaining[0]] = _RadixNode(remaining, True, value)
                self._node_count += 1
                self._size += 1
                return

            common = _common_prefix_len(remaining, edge.label)
            if common == len(edge.label):
                if common == len(remaining):
                    if not edge.is_terminal:
                        edge.is_terminal = True
                        self._size += 1
                    edge.value = value
                    return
                cur = edge
                remaining = remaining[common:]
            else:
                split_node = _RadixNode(edge.label[:common])
                self._node_count += 1
                cur.children[split_node.label[0]] = split_node

                edge.label = edge.label[common:]
                split_node.children[edge.label[0]] = edge

                if common == len(remaining):
                    split_node.is_terminal = True
                    split_node.value = value
                    self._size += 1
                else:
                    tail = _RadixNode(remaining[common:], True, value)
                    self._node_count += 1
                    split_node.children[tail.label[0]] = tail
                    self._size += 1
                return

    def get(self, key: str) -> dict[str, bool | str | None]:
        if not isinstance(key, str) or len(key) == 0:
            raise ValueError("key must be a non-empty str")

        cur = self._root
        offset = 0
        while offset < len(key):
            edge = cur.children.get(key[offset])
            if edge is None or not key.startswith(edge.label, offset):
                return {"found": False, "value": None}
            offset += len(edge.label)
            cur = edge

        if cur.is_terminal:
            return {"found": True, "value": cur.value}
        return {"found": False, "value": None}

    def longest_prefix_match(self, path: str) -> dict[str, str | None]:
        if not isinstance(path, str):
            raise ValueError("path must be a str")

        cur = self._root
        offset = 0
        built = ""
        matched_key: str | None = None
        value: str | None = None

        while offset < len(path):
            edge = cur.children.get(path[offset])
            if edge is None or not path.startswith(edge.label, offset):
                break
            offset += len(edge.label)
            built += edge.label
            cur = edge
            if cur.is_terminal:
                matched_key = built
                value = cur.value

        return {"matched_key": matched_key, "value": value}

    def delete(self, key: str) -> bool:
        if not isinstance(key, str) or len(key) == 0:
            raise ValueError("key must be a non-empty str")

        trail: list[tuple[_RadixNode, _RadixNode]] = []
        cur = self._root
        offset = 0

        while offset < len(key):
            edge = cur.children.get(key[offset])
            if edge is None or not key.startswith(edge.label, offset):
                return False
            trail.append((cur, edge))
            offset += len(edge.label)
            cur = edge

        if not cur.is_terminal:
            return False
        cur.is_terminal = False
        cur.value = None
        self._size -= 1

        for parent, node in reversed(trail):
            if not node.is_terminal and not node.children:
                del parent.children[node.label[0]]
                self._node_count -= 1
            elif not node.is_terminal and len(node.children) == 1:
                only_child = next(iter(node.children.values()))
                only_child.label = node.label + only_child.label
                parent.children[only_child.label[0]] = only_child
                self._node_count -= 1
            else:
                break

        return True

    def stats(self) -> dict[str, int]:
        compressed = 0
        stack = [self._root]
        while stack:
            cur = stack.pop()
            for child in cur.children.values():
                if len(child.label) > 1:
                    compressed += 1
                stack.append(child)
        return {
            "size": self._size,
            "node_count": self._node_count,
            "compressed_edges": compressed,
        }
