from __future__ import annotations

import math


def _is_int(value: object) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _analyze_snapshot(snapshot: dict) -> dict:
    if not isinstance(snapshot, dict):
        raise ValueError("snapshot must be a dict")
    tick = snapshot.get("tick")
    roots = snapshot.get("roots")
    nodes = snapshot.get("nodes")
    if not _is_int(tick) or tick < 0:
        raise ValueError("tick must be a non-negative integer")
    if not isinstance(roots, list) or not isinstance(nodes, list):
        raise ValueError("roots and nodes must be lists")

    node_map: dict[str, dict] = {}
    for node in nodes:
        if not isinstance(node, dict):
            raise ValueError("each node must be a dict")
        nid = node.get("id")
        tag = node.get("tag")
        sz = node.get("size_bytes")
        refs = node.get("refs")
        if not isinstance(nid, str) or len(nid.strip()) == 0:
            raise ValueError("node.id must be non-empty")
        if not isinstance(tag, str) or len(tag.strip()) == 0:
            raise ValueError("node.tag must be non-empty")
        if nid in node_map:
            raise ValueError(f"Duplicate node id: {nid}")
        if not _is_int(sz) or sz < 0 or sz > 100_000_000:
            raise ValueError("size_bytes must be between 0 and 100,000,000")
        if not isinstance(refs, list):
            raise ValueError("refs must be a list")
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

    dfs_visited: set[str] = set()
    dfs_post: list[str] = []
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
    tag_bytes: dict[str, int] = {}
    retained_bytes: dict[str, int] = {}
    node_info: dict[str, tuple[str, int]] = {}

    if n == 0:
        return {
            "tick": tick,
            "total_reachable_bytes": 0,
            "tag_bytes": tag_bytes,
            "retained_bytes": retained_bytes,
            "node_info": node_info,
        }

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
        nid = reachable_order[u - 1]
        node = node_map[nid]
        sz = node["size_bytes"]
        tag = node["tag"]
        retained[u] = sz
        total_bytes += sz
        tag_bytes[tag] = tag_bytes.get(tag, 0) + sz
        node_info[nid] = (tag, sz)
    for u in range(n, 0, -1):
        retained[idoms[u]] += retained[u]
    for u in range(1, n + 1):
        retained_bytes[reachable_order[u - 1]] = retained[u]

    return {
        "tick": tick,
        "total_reachable_bytes": total_bytes,
        "tag_bytes": tag_bytes,
        "retained_bytes": retained_bytes,
        "node_info": node_info,
    }


def analyze_memory_traffic(snapshots: list[dict], config: dict) -> dict:
    if not isinstance(snapshots, list) or len(snapshots) < 2:
        raise ValueError("snapshots must contain at least 2 entries")
    if not isinstance(config, dict):
        raise ValueError("config must be a dict")

    min_growth_ticks = config.get("min_growth_ticks")
    min_net_growth_bytes = config.get("min_net_growth_bytes")
    min_slope = config.get("min_retained_slope_bytes_per_tick")

    if not _is_int(min_growth_ticks) or min_growth_ticks < 1:
        raise ValueError("min_growth_ticks must be >= 1")
    if not _is_int(min_net_growth_bytes) or min_net_growth_bytes < 1:
        raise ValueError("min_net_growth_bytes must be >= 1")
    if (
        isinstance(min_slope, bool)
        or not isinstance(min_slope, (int, float))
        or not math.isfinite(float(min_slope))
        or float(min_slope) <= 0.0
    ):
        raise ValueError("min_retained_slope_bytes_per_tick must be finite > 0")
    min_slope_f = float(min_slope)

    analyzed: list[dict] = []
    for i, snap in enumerate(snapshots):
        parsed = _analyze_snapshot(snap)
        if i > 0 and parsed["tick"] <= analyzed[i - 1]["tick"]:
            raise ValueError("snapshot ticks must strictly increase")
        analyzed.append(parsed)

    first = analyzed[0]
    last = analyzed[-1]
    tick_span = last["tick"] - first["tick"]
    net_heap_growth = last["total_reachable_bytes"] - first["total_reachable_bytes"]
    heap_slope = net_heap_growth / tick_span

    consec = 0
    streak = 0
    for i in range(1, len(analyzed)):
        if analyzed[i]["total_reachable_bytes"] > analyzed[i - 1]["total_reachable_bytes"]:
            streak += 1
            if streak > consec:
                consec = streak
        else:
            streak = 0

    all_tags: set[str] = set()
    for snap in analyzed:
        all_tags.update(snap["tag_bytes"].keys())

    suspect_tags: list[dict] = []
    for tag in all_tags:
        init_b = first["tag_bytes"].get(tag, 0)
        final_b = last["tag_bytes"].get(tag, 0)
        net_b = final_b - init_b
        slope = net_b / tick_span
        g_ticks = 0
        for i in range(1, len(analyzed)):
            if analyzed[i]["tag_bytes"].get(tag, 0) > analyzed[i - 1]["tag_bytes"].get(tag, 0):
                g_ticks += 1

        if net_b >= min_net_growth_bytes and g_ticks >= min_growth_ticks and slope >= min_slope_f:
            suspect_tags.append(
                {
                    "tag": tag,
                    "initial_bytes": init_b,
                    "final_bytes": final_b,
                    "net_growth_bytes": net_b,
                    "growth_ticks": g_ticks,
                    "slope_bytes_per_tick": slope,
                }
            )

    suspect_tags.sort(key=lambda item: (-item["slope_bytes_per_tick"], item["tag"]))

    top_retainers: list[dict] = []
    for nid, final_ret in last["retained_bytes"].items():
        init_ret = first["retained_bytes"].get(nid, 0)
        ret_growth = final_ret - init_ret
        if ret_growth > 0:
            tag, shallow = last["node_info"][nid]
            top_retainers.append(
                {
                    "id": nid,
                    "tag": tag,
                    "final_shallow_bytes": shallow,
                    "final_retained_bytes": final_ret,
                    "retained_growth_bytes": ret_growth,
                }
            )

    top_retainers.sort(key=lambda item: (-item["retained_growth_bytes"], item["id"]))

    return {
        "leak_detected": len(suspect_tags) > 0,
        "net_heap_growth_bytes": net_heap_growth,
        "heap_slope_bytes_per_tick": heap_slope,
        "consecutive_growth_ticks": consec,
        "suspect_tags": suspect_tags,
        "top_retainers": top_retainers,
    }
