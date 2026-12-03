export interface RefCountStats {
  liveCount: number;
  reclaimedCount: number;
  liveBytes: number;
  leakedCycleIds: string[];
  leakedBytes: number;
}

interface HeapNode {
  sizeBytes: number;
  rootRefs: number;
  refCount: number;
  outgoing: Set<string>;
}

function compareOrdinal(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export class RefCountHeap {
  private readonly live = new Map<string, HeapNode>();
  private reclaimedTotal = 0;

  private getNode(id: string): HeapNode {
    if (typeof id !== 'string' || !this.live.has(id)) {
      throw new Error(`Unknown or reclaimed object id: ${String(id)}`);
    }
    return this.live.get(id)!;
  }

  private decrementAndCascade(startId: string): number {
    let freedNow = 0;
    const queue: string[] = [startId];
    let head = 0;

    while (head < queue.length) {
      const targetId = queue[head++];
      const node = this.live.get(targetId);
      if (!node) {
        continue;
      }
      node.refCount--;
      if (node.refCount === 0) {
        const children = [...node.outgoing];
        node.outgoing.clear();
        this.live.delete(targetId);
        this.reclaimedTotal++;
        freedNow++;
        for (const childId of children) {
          if (this.live.has(childId)) {
            queue.push(childId);
          }
        }
      }
    }

    return freedNow;
  }

  allocate(id: string, sizeBytes: number): void {
    if (typeof id !== 'string' || id.trim().length === 0) {
      throw new Error('id must be a non-empty string');
    }
    if (this.live.has(id)) {
      throw new Error(`Duplicate object id: ${id}`);
    }
    if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 1 || sizeBytes > 100_000_000) {
      throw new Error('sizeBytes must be an integer between 1 and 100,000,000');
    }

    this.live.set(id, {
      sizeBytes,
      rootRefs: 1,
      refCount: 1,
      outgoing: new Set<string>(),
    });
  }

  addEdge(fromId: string, toId: string): void {
    const from = this.getNode(fromId);
    const to = this.getNode(toId);
    if (!from.outgoing.has(toId)) {
      from.outgoing.add(toId);
      to.refCount++;
    }
  }

  removeEdge(fromId: string, toId: string): number {
    const from = this.getNode(fromId);
    this.getNode(toId);
    if (!from.outgoing.has(toId)) {
      throw new Error(`Edge ${fromId} -> ${toId} does not exist`);
    }
    from.outgoing.delete(toId);
    return this.decrementAndCascade(toId);
  }

  releaseRoot(id: string): number {
    const node = this.getNode(id);
    if (node.rootRefs <= 0) {
      throw new Error(`Object ${id} already has zero root references`);
    }
    node.rootRefs--;
    return this.decrementAndCascade(id);
  }

  detectLeakedCycles(): string[] {
    const visited = new Set<string>();
    const queue: string[] = [];

    for (const [id, node] of this.live) {
      if (node.rootRefs > 0) {
        visited.add(id);
        queue.push(id);
      }
    }

    let head = 0;
    while (head < queue.length) {
      const currId = queue[head++];
      const curr = this.live.get(currId);
      if (!curr) continue;
      for (const nextId of curr.outgoing) {
        if (!visited.has(nextId) && this.live.has(nextId)) {
          visited.add(nextId);
          queue.push(nextId);
        }
      }
    }

    const leaked: string[] = [];
    for (const id of this.live.keys()) {
      if (!visited.has(id)) {
        leaked.push(id);
      }
    }
    leaked.sort(compareOrdinal);
    return leaked;
  }

  stats(): RefCountStats {
    let liveBytes = 0;
    for (const node of this.live.values()) {
      liveBytes += node.sizeBytes;
    }
    const leakedCycleIds = this.detectLeakedCycles();
    let leakedBytes = 0;
    for (const id of leakedCycleIds) {
      leakedBytes += this.live.get(id)!.sizeBytes;
    }

    return {
      liveCount: this.live.size,
      reclaimedCount: this.reclaimedTotal,
      liveBytes,
      leakedCycleIds,
      leakedBytes,
    };
  }
}
