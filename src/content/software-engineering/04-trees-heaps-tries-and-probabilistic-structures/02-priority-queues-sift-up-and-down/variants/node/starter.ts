export interface QueueItem {
  id: string;
  priority: number;
}

export class MinPriorityQueue {
  get size(): number {
    return 0;
  }

  get isEmpty(): boolean {
    return true;
  }

  push(id: string, priority: number): number {
    // TODO: validate id/priority, push with monotonic seq tie-breaker, sift up, and return swaps
    void id;
    void priority;
    return 0;
  }

  pop(): QueueItem | null {
    // TODO: extract root, move tail to index 0, sift down against smaller child, return { id, priority }
    return null;
  }

  peek(): QueueItem | null {
    // TODO: return min item without removing or null when empty
    return null;
  }
}

export function scheduleTopK(items: QueueItem[], k: number): QueueItem[] {
  // TODO: validate dense items and k >= 0, then return top k items using MinPriorityQueue
  void items;
  void k;
  return [];
}
