class _TrieNode:
    __slots__ = ("children", "is_terminal", "value")

    def __init__(self) -> None:
        self.children: dict[str, _TrieNode] = {}
        self.is_terminal = False
        self.value: str | None = None


class PrefixTrie:
    def __init__(self) -> None:
        self._root = _TrieNode()
        self._size = 0
        self._node_count = 1

    @property
    def size(self) -> int:
        return self._size

    @property
    def node_count(self) -> int:
        return self._node_count

    def _walk(self, text: str) -> _TrieNode | None:
        cur = self._root
        for ch in text:
            nxt = cur.children.get(ch)
            if nxt is None:
                return None
            cur = nxt
        return cur

    def insert(self, word: str, value: str) -> None:
        if not isinstance(word, str) or len(word) == 0:
            raise ValueError("word must be a non-empty str")
        if not isinstance(value, str):
            raise ValueError("value must be a str")

        cur = self._root
        for ch in word:
            nxt = cur.children.get(ch)
            if nxt is None:
                nxt = _TrieNode()
                cur.children[ch] = nxt
                self._node_count += 1
            cur = nxt

        if not cur.is_terminal:
            cur.is_terminal = True
            self._size += 1
        cur.value = value

    def search(self, word: str) -> dict[str, bool | str | None]:
        if not isinstance(word, str) or len(word) == 0:
            raise ValueError("word must be a non-empty str")
        node = self._walk(word)
        if node is None or not node.is_terminal:
            return {"found": False, "value": None}
        return {"found": True, "value": node.value}

    def starts_with(self, prefix: str) -> bool:
        if not isinstance(prefix, str):
            raise ValueError("prefix must be a str")
        if self._size == 0:
            return False
        return self._walk(prefix) is not None

    def autocomplete(self, prefix: str, limit: int = 10) -> list[str]:
        if not isinstance(prefix, str):
            raise ValueError("prefix must be a str")
        if isinstance(limit, bool) or not isinstance(limit, int) or limit < 0:
            raise ValueError("limit must be a non-negative integer")
        if limit == 0 or self._size == 0:
            return []

        start = self._walk(prefix)
        if start is None:
            return []

        matches: list[str] = []
        stack: list[tuple[_TrieNode, str]] = [(start, prefix)]

        while stack and len(matches) < limit:
            node, word = stack.pop()
            if node.is_terminal:
                matches.append(word)
                if len(matches) == limit:
                    break
            for ch in sorted(node.children.keys(), reverse=True):
                stack.append((node.children[ch], word + ch))

        return matches

    def delete(self, word: str) -> bool:
        if not isinstance(word, str) or len(word) == 0:
            raise ValueError("word must be a non-empty str")

        trail: list[tuple[_TrieNode, str, _TrieNode]] = []
        cur = self._root
        for ch in word:
            nxt = cur.children.get(ch)
            if nxt is None:
                return False
            trail.append((cur, ch, nxt))
            cur = nxt

        if not cur.is_terminal:
            return False
        cur.is_terminal = False
        cur.value = None
        self._size -= 1

        for parent, ch, node in reversed(trail):
            if not node.is_terminal and not node.children:
                del parent.children[ch]
                self._node_count -= 1
            else:
                break

        return True
