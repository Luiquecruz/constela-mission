export interface TrafficNode {
  id: string;
  tag: string;
  sizeBytes: number;
  refs: string[];
}

export interface TrafficSnapshot {
  tick: number;
  roots: string[];
  nodes: TrafficNode[];
}

export interface LeakDetectorConfig {
  minGrowthTicks: number;
  minNetGrowthBytes: number;
  minRetainedSlopeBytesPerTick: number;
}

export interface SuspectTagReport {
  tag: string;
  initialBytes: number;
  finalBytes: number;
  netGrowthBytes: number;
  growthTicks: number;
  slopeBytesPerTick: number;
}

export interface RetainerReport {
  id: string;
  tag: string;
  finalShallowBytes: number;
  finalRetainedBytes: number;
  retainedGrowthBytes: number;
}

export interface LeakDetectionReport {
  leakDetected: boolean;
  netHeapGrowthBytes: number;
  heapSlopeBytesPerTick: number;
  consecutiveGrowthTicks: number;
  suspectTags: SuspectTagReport[];
  topRetainers: RetainerReport[];
}

interface AnalyzedSnapshot {
  tick: number;
  totalReachableBytes: number;
  tagBytes: Map<string, number>;
  retainedBytes: Map<string, number>;
  nodeInfo: Map<string, { tag: string; shallowBytes: number }>;
}

function compareOrdinal(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function analyzeSingleSnapshot(snapshot: TrafficSnapshot): AnalyzedSnapshot {
  if (!snapshot || typeof snapshot !== 'object') {
    throw new Error('snapshot must be an object');
  }
  if (!Number.isSafeInteger(snapshot.tick) || snapshot.tick < 0) {
    throw new Error('snapshot.tick must be a non-negative safe integer');
  }
  if (!Array.isArray(snapshot.roots) || !Array.isArray(snapshot.nodes)) {
    throw new Error('snapshot must contain roots and nodes arrays');
  }

  const nodeMap = new Map<string, TrafficNode>();
  for (const node of snapshot.nodes) {
    if (!node || typeof node !== 'object') {
      throw new Error('each node must be an object');
    }
    if (typeof node.id !== 'string' || node.id.trim().length === 0) {
      throw new Error('node.id must be a non-empty string');
    }
    if (typeof node.tag !== 'string' || node.tag.trim().length === 0) {
      throw new Error('node.tag must be a non-empty string');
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
  const seenRoots = new Set<string>();
  for (const rootId of snapshot.roots) {
    if (typeof rootId !== 'string' || !nodeMap.has(rootId)) {
      throw new Error(`Unknown root id: ${String(rootId)}`);
    }
    if (!seenRoots.has(rootId)) {
      seenRoots.add(rootId);
      uniqueRoots.push(rootId);
    }
  }

  const dfsVisited = new Set<string>();
  const dfsPost: string[] = [];
  for (let rIdx = uniqueRoots.length - 1; rIdx >= 0; rIdx--) {
    const rootId = uniqueRoots[rIdx];
    if (dfsVisited.has(rootId)) continue;
    dfsVisited.add(rootId);
    const stack: Array<{ id: string; expanded: boolean }> = [{ id: rootId, expanded: false }];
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
        dfsPost.push(top.id);
      }
    }
  }

  const n = dfsPost.length;
  const tagBytes = new Map<string, number>();
  const retainedBytes = new Map<string, number>();
  const nodeInfo = new Map<string, { tag: string; shallowBytes: number }>();

  if (n === 0) {
    return {
      tick: snapshot.tick,
      totalReachableBytes: 0,
      tagBytes,
      retainedBytes,
      nodeInfo,
    };
  }

  const reachableOrder: string[] = new Array(n);
  const idxOf = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const id = dfsPost[n - 1 - i];
    reachableOrder[i] = id;
    idxOf.set(id, i + 1);
  }

  const preds: number[][] = Array.from({ length: n + 1 }, () => []);
  for (const r of uniqueRoots) {
    preds[idxOf.get(r)!].push(0);
  }
  for (let i = 0; i < n; i++) {
    const u = i + 1;
    const seenEdge = new Set<number>();
    for (const ref of nodeMap.get(reachableOrder[i])!.refs) {
      const v = idxOf.get(ref)!;
      if (!seenEdge.has(v)) {
        seenEdge.add(v);
        preds[v].push(u);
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
    const id = reachableOrder[u - 1];
    const node = nodeMap.get(id)!;
    retained[u] = node.sizeBytes;
    totalReachableBytes += node.sizeBytes;
    tagBytes.set(node.tag, (tagBytes.get(node.tag) ?? 0) + node.sizeBytes);
    nodeInfo.set(id, { tag: node.tag, shallowBytes: node.sizeBytes });
  }
  for (let u = n; u >= 1; u--) {
    retained[idoms[u]] += retained[u];
  }
  for (let u = 1; u <= n; u++) {
    retainedBytes.set(reachableOrder[u - 1], retained[u]);
  }

  return {
    tick: snapshot.tick,
    totalReachableBytes,
    tagBytes,
    retainedBytes,
    nodeInfo,
  };
}

export function analyzeMemoryTraffic(
  snapshots: TrafficSnapshot[],
  config: LeakDetectorConfig,
): LeakDetectionReport {
  if (!Array.isArray(snapshots) || snapshots.length < 2) {
    throw new Error('snapshots must contain at least 2 captures');
  }
  if (!config || typeof config !== 'object') {
    throw new Error('config must be an object');
  }
  if (!Number.isSafeInteger(config.minGrowthTicks) || config.minGrowthTicks < 1) {
    throw new Error('minGrowthTicks must be an integer >= 1');
  }
  if (!Number.isSafeInteger(config.minNetGrowthBytes) || config.minNetGrowthBytes < 1) {
    throw new Error('minNetGrowthBytes must be an integer >= 1');
  }
  if (
    typeof config.minRetainedSlopeBytesPerTick !== 'number' ||
    !Number.isFinite(config.minRetainedSlopeBytesPerTick) ||
    config.minRetainedSlopeBytesPerTick <= 0
  ) {
    throw new Error('minRetainedSlopeBytesPerTick must be a finite number > 0');
  }

  const analyzed: AnalyzedSnapshot[] = [];
  for (let i = 0; i < snapshots.length; i++) {
    const parsed = analyzeSingleSnapshot(snapshots[i]);
    if (i > 0 && parsed.tick <= analyzed[i - 1].tick) {
      throw new Error('snapshot ticks must strictly increase');
    }
    analyzed.push(parsed);
  }

  const first = analyzed[0];
  const last = analyzed[analyzed.length - 1];
  const tickSpan = last.tick - first.tick;
  const netHeapGrowthBytes = last.totalReachableBytes - first.totalReachableBytes;
  const heapSlopeBytesPerTick = netHeapGrowthBytes / tickSpan;

  let consecutiveGrowthTicks = 0;
  let currentStreak = 0;
  for (let i = 1; i < analyzed.length; i++) {
    if (analyzed[i].totalReachableBytes > analyzed[i - 1].totalReachableBytes) {
      currentStreak++;
      if (currentStreak > consecutiveGrowthTicks) {
        consecutiveGrowthTicks = currentStreak;
      }
    } else {
      currentStreak = 0;
    }
  }

  const allTags = new Set<string>();
  for (const snap of analyzed) {
    for (const tag of snap.tagBytes.keys()) {
      allTags.add(tag);
    }
  }

  const suspectTags: SuspectTagReport[] = [];
  for (const tag of allTags) {
    const initialBytes = first.tagBytes.get(tag) ?? 0;
    const finalBytes = last.tagBytes.get(tag) ?? 0;
    const netGrowthBytes = finalBytes - initialBytes;
    const slopeBytesPerTick = netGrowthBytes / tickSpan;

    let growthTicks = 0;
    for (let i = 1; i < analyzed.length; i++) {
      const prev = analyzed[i - 1].tagBytes.get(tag) ?? 0;
      const curr = analyzed[i].tagBytes.get(tag) ?? 0;
      if (curr > prev) {
        growthTicks++;
      }
    }

    if (
      netGrowthBytes >= config.minNetGrowthBytes &&
      growthTicks >= config.minGrowthTicks &&
      slopeBytesPerTick >= config.minRetainedSlopeBytesPerTick
    ) {
      suspectTags.push({
        tag,
        initialBytes,
        finalBytes,
        netGrowthBytes,
        growthTicks,
        slopeBytesPerTick,
      });
    }
  }

  suspectTags.sort(
    (a, b) => b.slopeBytesPerTick - a.slopeBytesPerTick || compareOrdinal(a.tag, b.tag),
  );

  const topRetainers: RetainerReport[] = [];
  for (const [id, finalRetainedBytes] of last.retainedBytes) {
    const initialRetainedBytes = first.retainedBytes.get(id) ?? 0;
    const retainedGrowthBytes = finalRetainedBytes - initialRetainedBytes;
    if (retainedGrowthBytes > 0) {
      const info = last.nodeInfo.get(id)!;
      topRetainers.push({
        id,
        tag: info.tag,
        finalShallowBytes: info.shallowBytes,
        finalRetainedBytes,
        retainedGrowthBytes,
      });
    }
  }

  topRetainers.sort(
    (a, b) => b.retainedGrowthBytes - a.retainedGrowthBytes || compareOrdinal(a.id, b.id),
  );

  return {
    leakDetected: suspectTags.length > 0,
    netHeapGrowthBytes,
    heapSlopeBytesPerTick,
    consecutiveGrowthTicks,
    suspectTags,
    topRetainers,
  };
}
