from __future__ import annotations


def analyze_heap_snapshot(snapshot: dict) -> dict:
    if not isinstance(snapshot, dict):
        raise ValueError("snapshot must be a dict")
    roots = snapshot.get("roots")
    nodes = snapshot.get("nodes")
    if not isinstance(roots, list) or not isinstance(nodes, list):
        raise ValueError("snapshot must contain roots and nodes lists")

    node_map: dict[str, dict] = {}
    for node in nodes:
        if not isinstance(node, dict):
            raise ValueError("each node must be a dict")
        nid = node.get("id")
        size_bytes = node.get("size_bytes")
        refs = node.get("refs")
        if not isinstance(nid, str) or len(nid.strip()) == 0:
            raise ValueError("node.id must be a non-empty string")
        if nid in node_map:
            raise ValueError(f"Duplicate node id: {nid}")
        if (
            not isinstance(size_bytes, int)
            or isinstance(size_bytes, bool)
            or size_bytes < 0
            or size_bytes > 100_000_000
        ):
            raise ValueError("size_bytes must be an int between 0 and 100,000,000")
        if not isinstance(refs, list):
            raise ValueError("node.refs must be a list")
        node_map[nid] = node

    for node in nodes:
        for ref in node["refs"]:
            if not isinstance(ref, str) or ref not in node_map:
                raise ValueError(f"Dangling reference {ref!r} from {node['id']}")

    unique_roots: list[str] = []
    seen_roots: set[str] = set()
    for root_id in roots:
        if not isinstance(root_id, str) or root_id not in node_map:
            raise ValueError(f"Unknown root id: {root_id!r}")
        if root_id not in seen_roots:
            seen_roots.add(root_id)
            unique_roots.append(root_id)

    dfs_post: list[str] = []
    dfs_visited: set[str] = set()
    for root_id in reversed(unique_roots):
        if root_id in dfs_visited:
            continue
        dfs_visited.add(root_id)
        stack: list[tuple[str, bool]] = [(root_id, False)]
        while stack:
            cid, expanded = stack.pop()
            if not expanded:
                stack.append((cid, True))
                refs = node_map[cid]["refs"]
                for i in range(len(refs) - 1, -1, -1):
                    nxt = refs[i]
                    if nxt not in dfs_visited:
                        dfs_visited.add(nxt)
                        stack.append((nxt, False))
            else:
                dfs_post.append(cid)

    reachable_order = list(reversed(dfs_post))
    n = len(reachable_order)
    if n == 0:
        return {"reachable_count": 0, "total_reachable_bytes": 0, "nodes": []}

    idx_of = {nid: i + 1 for i, nid in enumerate(reachable_order)}
    preds: list[list[int]] = [[] for _ in range(n + 1)]
    for root_id in unique_roots:
        preds[idx_of[root_id]].append(0)
    for i, nid in enumerate(reachable_order):
        u = i + 1
        seen_edge: set[int] = set()
        for ref in node_map[nid]["refs"]:
            v = idx_of[ref]
            if v not in seen_edge:
                seen_edge.add(v)
                preds[v].append(u)

    idoms = [-1] * (n + 1)
    idoms[0] = 0

    def intersect(b1: int, b2: int) -> int:
        f1, f2 = b1, b2
        while f1 != f2:
            while f1 > f2:
                f1 = idoms[f1]
            while f2 > f1:
                f2 = idoms[f2]
        return f1

    changed = True
    while changed:
        changed = False
        for u in range(1, n + 1):
            p_list = preds[u]
            new_idom = -1
            for p in p_list:
                if idoms[p] != -1:
                    new_idom = p
                    break
            for p in p_list:
                if p != new_idom and idoms[p] != -1:
                    new_idom = intersect(p, new_idom)
            if idoms[u] != new_idom:
                idoms[u] = new_idom
                changed = True

    retained = [0] * (n + 1)
    total_bytes = 0
    for u in range(1, n + 1):
        sz = node_map[reachable_order[u - 1]]["size_bytes"]
        retained[u] = sz
        total_bytes += sz
    for u in range(n, 0, -1):
        retained[idoms[u]] += retained[u]

    reports: list[dict] = []
    for u in range(1, n + 1):
        nid = reachable_order[u - 1]
        idom_idx = idoms[u]
        reports.append(
            {
                "id": nid,
                "shallow_bytes": node_map[nid]["size_bytes"],
                "retained_bytes": retained[u],
                "immediate_dominator": None if idom_idx == 0 else reachable_order[idom_idx - 1],
            }
        )

    reports.sort(key=lambda item: (-item["retained_bytes"], item["id"]))
    return {
        "reachable_count": n,
        "total_reachable_bytes": total_bytes,
        "nodes": reports,
    }
