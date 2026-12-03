export interface GenerationalGcConfig {
  edenCapacityBytes: number;
  promotionAge: number;
}

export interface MinorCollectResult {
  reclaimedCount: number;
  reclaimedBytes: number;
  promotedCount: number;
  promotedIds: string[];
  rememberedRootsScanned: number;
}

export interface MajorCollectResult {
  reclaimedCount: number;
  reclaimedBytes: number;
  liveCount: number;
  liveBytes: number;
}

export interface GenerationalStats {
  gen0Count: number;
  gen1Count: number;
  gen2Count: number;
  rememberedSetSize: number;
  minorCollections: number;
  majorCollections: number;
  totalPromotions: number;
}

interface GenNode {
  sizeBytes: number;
  gen: 0 | 1 | 2;
  age: number;
  outgoing: Set<string>;
}

function compareOrdinal(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export class GenerationalGc {
  private readonly edenCapacityBytes: number;
  private readonly promotionAge: number;
  private readonly heap = new Map<string, GenNode>();
  private readonly roots = new Set<string>();
  private readonly remembered = new Map<string, Set<string>>();
  private minorCollections = 0;
  private majorCollections = 0;
  private totalPromotions = 0;

  constructor(config: GenerationalGcConfig) {
    if (!config || typeof config !== 'object') {
      throw new Error('config must be an object');
    }
    const { edenCapacityBytes, promotionAge } = config;
    if (
      !Number.isSafeInteger(edenCapacityBytes) ||
      edenCapacityBytes < 1 ||
      edenCapacityBytes > 100_000_000
    ) {
      throw new Error('edenCapacityBytes must be an integer between 1 and 100,000,000');
    }
    if (!Number.isSafeInteger(promotionAge) || promotionAge < 1 || promotionAge > 10) {
      throw new Error('promotionAge must be an integer between 1 and 10');
    }
    this.edenCapacityBytes = edenCapacityBytes;
    this.promotionAge = promotionAge;
  }

  private requireNode(id: string): GenNode {
    if (typeof id !== 'string' || !this.heap.has(id)) {
      throw new Error(`Unknown or collected object id: ${String(id)}`);
    }
    return this.heap.get(id)!;
  }

  private rebuildRememberedSet(): void {
    this.remembered.clear();
    for (const [fromId, fromNode] of this.heap) {
      if (fromNode.gen !== 2) continue;
      for (const toId of fromNode.outgoing) {
        const toNode = this.heap.get(toId);
        if (toNode && toNode.gen < 2) {
          let targets = this.remembered.get(fromId);
          if (!targets) {
            targets = new Set<string>();
            this.remembered.set(fromId, targets);
          }
          targets.add(toId);
        }
      }
    }
  }

  private rememberedCount(): number {
    let count = 0;
    for (const targets of this.remembered.values()) {
      count += targets.size;
    }
    return count;
  }

  allocate(id: string, sizeBytes: number): void {
    if (typeof id !== 'string' || id.trim().length === 0) {
      throw new Error('id must be a non-empty string');
    }
    if (this.heap.has(id)) {
      throw new Error(`Duplicate object id: ${id}`);
    }
    if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 1 || sizeBytes > this.edenCapacityBytes) {
      throw new Error('sizeBytes must be an integer between 1 and edenCapacityBytes');
    }
    this.heap.set(id, {
      sizeBytes,
      gen: 0,
      age: 0,
      outgoing: new Set<string>(),
    });
  }

  addRoot(id: string): void {
    this.requireNode(id);
    this.roots.add(id);
  }

  removeRoot(id: string): void {
    this.requireNode(id);
    this.roots.delete(id);
  }

  addReference(fromId: string, toId: string): void {
    const from = this.requireNode(fromId);
    const to = this.requireNode(toId);
    from.outgoing.add(toId);
    if (from.gen === 2 && to.gen < 2) {
      let targets = this.remembered.get(fromId);
      if (!targets) {
        targets = new Set<string>();
        this.remembered.set(fromId, targets);
      }
      targets.add(toId);
    }
  }

  removeReference(fromId: string, toId: string): void {
    const from = this.requireNode(fromId);
    this.requireNode(toId);
    from.outgoing.delete(toId);
    const targets = this.remembered.get(fromId);
    if (targets) {
      targets.delete(toId);
      if (targets.size === 0) {
        this.remembered.delete(fromId);
      }
    }
  }

  minorCollect(): MinorCollectResult {
    this.minorCollections++;
    const markedYoung = new Set<string>();
    const queue: string[] = [];

    for (const rootId of this.roots) {
      const node = this.heap.get(rootId);
      if (node && node.gen < 2 && !markedYoung.has(rootId)) {
        markedYoung.add(rootId);
        queue.push(rootId);
      }
    }

    let rememberedRootsScanned = 0;
    for (const [fromId, targets] of this.remembered) {
      const fromNode = this.heap.get(fromId);
      if (!fromNode || fromNode.gen !== 2) continue;
      for (const toId of targets) {
        const toNode = this.heap.get(toId);
        if (toNode && toNode.gen < 2) {
          rememberedRootsScanned++;
          if (!markedYoung.has(toId)) {
            markedYoung.add(toId);
            queue.push(toId);
          }
        }
      }
    }

    let head = 0;
    while (head < queue.length) {
      const currId = queue[head++];
      const curr = this.heap.get(currId);
      if (!curr) continue;
      for (const nextId of curr.outgoing) {
        const nextNode = this.heap.get(nextId);
        if (nextNode && nextNode.gen < 2 && !markedYoung.has(nextId)) {
          markedYoung.add(nextId);
          queue.push(nextId);
        }
      }
    }

    const deadYoung: string[] = [];
    let reclaimedBytes = 0;
    for (const [id, node] of this.heap) {
      if (node.gen < 2 && !markedYoung.has(id)) {
        deadYoung.push(id);
        reclaimedBytes += node.sizeBytes;
      }
    }

    for (const deadId of deadYoung) {
      this.heap.delete(deadId);
      this.roots.delete(deadId);
    }
    for (const node of this.heap.values()) {
      for (const deadId of deadYoung) {
        node.outgoing.delete(deadId);
      }
    }

    const promotedIds: string[] = [];
    for (const id of markedYoung) {
      const node = this.heap.get(id)!;
      node.age++;
      if (node.age >= this.promotionAge) {
        node.gen = 2;
        promotedIds.push(id);
        this.totalPromotions++;
      } else {
        node.gen = 1;
      }
    }

    this.rebuildRememberedSet();
    promotedIds.sort(compareOrdinal);

    return {
      reclaimedCount: deadYoung.length,
      reclaimedBytes,
      promotedCount: promotedIds.length,
      promotedIds,
      rememberedRootsScanned,
    };
  }

  majorCollect(): MajorCollectResult {
    this.majorCollections++;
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

    const dead: string[] = [];
    let reclaimedBytes = 0;
    for (const [id, node] of this.heap) {
      if (!marked.has(id)) {
        dead.push(id);
        reclaimedBytes += node.sizeBytes;
      }
    }

    for (const deadId of dead) {
      this.heap.delete(deadId);
      this.roots.delete(deadId);
    }
    let liveBytes = 0;
    for (const node of this.heap.values()) {
      liveBytes += node.sizeBytes;
      for (const deadId of dead) {
        node.outgoing.delete(deadId);
      }
    }

    this.rebuildRememberedSet();
    return {
      reclaimedCount: dead.length,
      reclaimedBytes,
      liveCount: this.heap.size,
      liveBytes,
    };
  }

  stats(): GenerationalStats {
    let gen0Count = 0;
    let gen1Count = 0;
    let gen2Count = 0;
    for (const node of this.heap.values()) {
      if (node.gen === 0) gen0Count++;
      else if (node.gen === 1) gen1Count++;
      else gen2Count++;
    }
    return {
      gen0Count,
      gen1Count,
      gen2Count,
      rememberedSetSize: this.rememberedCount(),
      minorCollections: this.minorCollections,
      majorCollections: this.majorCollections,
      totalPromotions: this.totalPromotions,
    };
  }
}
