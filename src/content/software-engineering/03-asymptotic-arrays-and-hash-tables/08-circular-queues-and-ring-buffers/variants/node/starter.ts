export type OverflowPolicy = 'reject' | 'overwrite';

export class RingBuffer {
  constructor(capacity: number, overflowPolicy: OverflowPolicy = 'reject') {
    // TODO: validate capacity and overflowPolicy and initialize fixed backing buffer
    void capacity;
    void overflowPolicy;
  }

  get size(): number {
    return 0;
  }

  get capacity(): number {
    return 0;
  }

  get droppedCount(): number {
    return 0;
  }

  get isEmpty(): boolean {
    return true;
  }

  get isFull(): boolean {
    return false;
  }

  enqueue(value: number): boolean {
    // TODO: validate integer value and write with reject/overwrite wrap-around handling
    void value;
    return false;
  }

  dequeue(): number | null {
    // TODO: remove and return oldest element or null when empty
    return null;
  }

  peek(): number | null {
    // TODO: return oldest element without removing or null when empty
    return null;
  }

  snapshot(): number[] {
    // TODO: return active items in FIFO order from head
    return [];
  }
}
