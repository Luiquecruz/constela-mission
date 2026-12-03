export interface SnapshotNodeInput {
  id: string;
  sizeBytes: number;
  refs: string[];
}

export interface HeapSnapshot {
  roots: string[];
  nodes: SnapshotNodeInput[];
}

export interface DominatorNodeReport {
  id: string;
  shallowBytes: number;
  retainedBytes: number;
  immediateDominator: string | null;
}

export interface HeapAnalysisResult {
  reachableCount: number;
  totalReachableBytes: number;
  nodes: DominatorNodeReport[];
}

function compareOrdinal(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export function analyzeHeapSnapshot(snapshot: HeapSnapshot): HeapAnalysisResult {
  if (!snapshot || typeof snapshot !== 'object') {
    throw new Error('snapshot must be an object');
  }
  if (!Array.isArray(snapshot.roots) || !Array.isArray(snapshot.nodes)) {
    throw new Error('snapshot must contain roots and nodes arrays');
  }

  const nodeMap = new Map<string, SnapshotNodeInput>();
  for (const node of snapshot.nodes) {
    if (!node || typeof node !== 'object') {
      throw new Error('each node must be an object');
    }
    if (typeof node.id !== 'string' || node.id.trim().length === 0) {
      throw new Error('node.id must be a non-empty string');
    }
    if (nodeMap.has(node.id)) {
      throw new Error(`Duplicate node id: ${node.id}`);
    }
    if (!Number.isSafeInteger(node.sizeBytes) || node.sizeBytes < 0 || node.sizeBytes > 100_000_000) {
      throw new Error('node.sizeBytes must be an integer between 0 and 100,000,000');
    }
    if (!Array.isArray(node.refs)) {
      throw new Error('node.refs must be an array');
    }
    nodeMap.set(node.id, node);
  }

  for (const node of snapshot.nodes) {
    for (const ref of node.refs) {
      if (typeof ref !== 'string' || !nodeMap.has(ref)) {
        throw new Error(`Dangling reference ${String(ref)} from ${node.id}`);
      }
    }
  }

  const uniqueRoots: string[] = [];
  const rootSet = new Set<string>();
  for (const rootId of snapshot.roots) {
    if (typeof rootId !== 'string' || !nodeMap.has(rootId)) {
      throw new Error(`Unknown root id: ${String(rootId)}`);
    }
    if (!rootSet.has(rootId)) {
      rootSet.add(rootId);
      uniqueRoots.push(rootId);
    }
  }

  const dfsPostOrder: string[] = [];
  const dfsVisited = new Set<string>();
  for (let rIdx = uniqueRoots.length - 1; rIdx >= 0; rIdx--) {
    const rootId = uniqueRoots[rIdx];
    if (dfsVisited.has(rootId)) continue;
    const stack: Array<{ id: string; expanded: boolean }> = [{ id: rootId, expanded: false }];
    dfsVisited.add(rootId);

    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      if (!top.expanded) {
        top.expanded = true;
        const refs = nodeMap.get(top.id)!.refs;
        for (let i = refs.length - 1; i >= 0; i--) {
          const nxt = refs[i];
          if (!dfsVisited.has(nxt)) {
            dfsVisited.add(nxt);
            stack.push({ id: nxt, expanded: false });
          }
        }
      } else {
        stack.pop();
        dfsPostOrder.push(top.id);
      }
    }
  }

  const n = dfsPostOrder.length;
  if (n === 0) {
    return { reachableCount: 0, totalReachableBytes: 0, nodes: [] };
  }

  const reachableOrder: string[] = new Array(n);
  const idxOf = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const id = dfsPostOrder[n - 1 - i];
    reachableOrder[i] = id;
    idxOf.set(id, i + 1);
  }

  const preds: number[][] = Array.from({ length: n + 1 }, () => []);
  for (const r of uniqueRoots) {
    preds[idxOf.get(r)!].push(0);
  }
  for (let i = 0; i < n; i++) {
    const uIdx = i + 1;
    const refs = nodeMap.get(reachableOrder[i])!.refs;
    const seenEdge = new Set<number>();
    for (const ref of refs) {
      const vIdx = idxOf.get(ref)!;
      if (!seenEdge.has(vIdx)) {
        seenEdge.add(vIdx);
        preds[vIdx].push(uIdx);
      }
    }
  }

  const idoms = new Array<number>(n + 1).fill(-1);
  idoms[0] = 0;

  const intersect = (b1: number, b2: number): number => {
    let f1 = b1;
    let f2 = b2;
    while (f1 !== f2) {
      while (f1 > f2) f1 = idoms[f1];
      while (f2 > f1) f2 = idoms[f2];
    }
    return f1;
  };

  let changed = true;
  while (changed) {
    changed = false;
    for (let u = 1; u <= n; u++) {
      const pList = preds[u];
      let newIdom = -1;
      for (let k = 0; k < pList.length; k++) {
        if (idoms[pList[k]] !== -1) {
          newIdom = pList[k];
          break;
        }
      }
      for (let k = 0; k < pList.length; k++) {
        const p = pList[k];
        if (p !== newIdom && idoms[p] !== -1) {
          newIdom = intersect(p, newIdom);
        }
      }
      if (idoms[u] !== newIdom) {
        idoms[u] = newIdom;
        changed = true;
      }
    }
  }

  const retained = new Array<number>(n + 1).fill(0);
  let totalReachableBytes = 0;
  for (let u = 1; u <= n; u++) {
    const sz = nodeMap.get(reachableOrder[u - 1])!.sizeBytes;
    retained[u] = sz;
    totalReachableBytes += sz;
  }
  for (let u = n; u >= 1; u--) {
    retained[idoms[u]] += retained[u];
  }

  const reports: DominatorNodeReport[] = [];
  for (let u = 1; u <= n; u++) {
    const id = reachableOrder[u - 1];
    const idomIdx = idoms[u];
    reports.push({
      id,
      shallowBytes: nodeMap.get(id)!.sizeBytes,
      retainedBytes: retained[u],
      immediateDominator: idomIdx === 0 ? null : reachableOrder[idomIdx - 1],
    });
  }

  reports.sort((a, b) => b.retainedBytes - a.retainedBytes || compareOrdinal(a.id, b.id));
  return {
    reachableCount: n,
    totalReachableBytes,
    nodes: reports,
  };
}
