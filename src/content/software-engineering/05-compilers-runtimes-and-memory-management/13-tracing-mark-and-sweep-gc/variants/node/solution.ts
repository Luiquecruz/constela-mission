export interface CollectResult {
  markedCount: number;
  sweptCount: number;
  reclaimedBytes: number;
  liveBytes: number;
  reclaimedIds: string[];
}

interface HeapObject {
  sizeBytes: number;
  outgoing: Set<string>;
}

function compareOrdinal(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export class MarkSweepCollector {
  private readonly heap = new Map<string, HeapObject>();
  private readonly roots = new Set<string>();

  private requireObj(id: string): HeapObject {
    if (typeof id !== 'string' || !this.heap.has(id)) {
      throw new Error(`Unknown or collected object id: ${String(id)}`);
    }
    return this.heap.get(id)!;
  }

  allocate(id: string, sizeBytes: number): void {
    if (typeof id !== 'string' || id.trim().length === 0) {
      throw new Error('id must be a non-empty string');
    }
    if (this.heap.has(id)) {
      throw new Error(`Duplicate object id: ${id}`);
    }
    if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 1 || sizeBytes > 100_000_000) {
      throw new Error('sizeBytes must be an integer between 1 and 100,000,000');
    }
    this.heap.set(id, { sizeBytes, outgoing: new Set<string>() });
  }

  addRoot(id: string): void {
    this.requireObj(id);
    this.roots.add(id);
  }

  removeRoot(id: string): void {
    this.requireObj(id);
    this.roots.delete(id);
  }

  addReference(fromId: string, toId: string): void {
    const from = this.requireObj(fromId);
    this.requireObj(toId);
    from.outgoing.add(toId);
  }

  removeReference(fromId: string, toId: string): void {
    const from = this.requireObj(fromId);
    this.requireObj(toId);
    from.outgoing.delete(toId);
  }

  collect(): CollectResult {
    const marked = new Set<string>();
    const queue: string[] = [];

    for (const rootId of this.roots) {
      if (this.heap.has(rootId) && !marked.has(rootId)) {
        marked.add(rootId);
        queue.push(rootId);
      }
    }

    let head = 0;
    while (head < queue.length) {
      const currId = queue[head++];
      const curr = this.heap.get(currId);
      if (!curr) continue;
      for (const nextId of curr.outgoing) {
        if (this.heap.has(nextId) && !marked.has(nextId)) {
          marked.add(nextId);
          queue.push(nextId);
        }
      }
    }

    const reclaimedIds: string[] = [];
    let reclaimedBytes = 0;
    let liveBytes = 0;

    for (const [id, obj] of this.heap) {
      if (!marked.has(id)) {
        reclaimedIds.push(id);
        reclaimedBytes += obj.sizeBytes;
      }
    }

    for (const deadId of reclaimedIds) {
      this.heap.delete(deadId);
      this.roots.delete(deadId);
    }

    for (const obj of this.heap.values()) {
      liveBytes += obj.sizeBytes;
      for (const deadId of reclaimedIds) {
        obj.outgoing.delete(deadId);
      }
    }

    reclaimedIds.sort(compareOrdinal);
    return {
      markedCount: marked.size,
      sweptCount: reclaimedIds.length,
      reclaimedBytes,
      liveBytes,
      reclaimedIds,
    };
  }

  liveIds(): string[] {
    const ids = [...this.heap.keys()];
    ids.sort(compareOrdinal);
    return ids;
  }
}
