export interface QueueItem {
  id: string;
  priority: number;
}

interface HeapNode {
  id: string;
  priority: number;
  seq: number;
}

const MAX_ITEMS = 100_000;

function comesBefore(a: HeapNode, b: HeapNode): boolean {
  if (a.priority !== b.priority) {
    return a.priority < b.priority;
  }
  return a.seq < b.seq;
}

export class MinPriorityQueue {
  private readonly heap: HeapNode[] = [];
  private nextSeq = 0;

  get size(): number {
    return this.heap.length;
  }

  get isEmpty(): boolean {
    return this.heap.length === 0;
  }

  push(id: string, priority: number): number {
    if (typeof id !== 'string' || id.length === 0) {
      throw new Error('id must be a non-empty string');
    }
    if (typeof priority !== 'number' || !Number.isFinite(priority)) {
      throw new Error('priority must be a finite number');
    }

    this.heap.push({ id, priority, seq: this.nextSeq++ });
    let idx = this.heap.length - 1;
    let swaps = 0;

    while (idx > 0) {
      const parent = Math.floor((idx - 1) / 2);
      if (!comesBefore(this.heap[idx], this.heap[parent])) {
        break;
      }
      const tmp = this.heap[parent];
      this.heap[parent] = this.heap[idx];
      this.heap[idx] = tmp;
      idx = parent;
      swaps++;
    }

    return swaps;
  }

  pop(): QueueItem | null {
    if (this.heap.length === 0) {
      return null;
    }
    const minNode = this.heap[0];
    const tail = this.heap.pop()!;
    if (this.heap.length > 0) {
      this.heap[0] = tail;
      this.siftDown(0);
    }
    return { id: minNode.id, priority: minNode.priority };
  }

  peek(): QueueItem | null {
    if (this.heap.length === 0) {
      return null;
    }
    return { id: this.heap[0].id, priority: this.heap[0].priority };
  }

  private siftDown(idx: number): void {
    const len = this.heap.length;
    while (true) {
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;
      let smallest = idx;

      if (left < len && comesBefore(this.heap[left], this.heap[smallest])) {
        smallest = left;
      }
      if (right < len && comesBefore(this.heap[right], this.heap[smallest])) {
        smallest = right;
      }
      if (smallest === idx) {
        break;
      }
      const tmp = this.heap[idx];
      this.heap[idx] = this.heap[smallest];
      this.heap[smallest] = tmp;
      idx = smallest;
    }
  }
}

export function scheduleTopK(items: QueueItem[], k: number): QueueItem[] {
  if (!Array.isArray(items) || items.length > MAX_ITEMS) {
    throw new Error('items must be an array with at most 100,000 elements');
  }
  if (!Number.isSafeInteger(k) || k < 0) {
    throw new Error('k must be a non-negative safe integer');
  }

  const pq = new MinPriorityQueue();
  for (let i = 0; i < items.length; i++) {
    if (!(i in items) || !items[i] || typeof items[i] !== 'object') {
      throw new Error('items must be a dense array of queue items');
    }
    pq.push(items[i].id, items[i].priority);
  }

  const count = Math.min(k, items.length);
  const result: QueueItem[] = [];
  for (let i = 0; i < count; i++) {
    result.push(pq.pop()!);
  }
  return result;
}
