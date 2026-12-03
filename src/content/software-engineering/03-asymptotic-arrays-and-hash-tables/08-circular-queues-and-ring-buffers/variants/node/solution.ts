export type OverflowPolicy = 'reject' | 'overwrite';

const MAX_CAPACITY = 100_000;

export class RingBuffer {
  private readonly buffer: number[];
  private readonly _capacity: number;
  private readonly overflowPolicy: OverflowPolicy;
  private head = 0;
  private tail = 0;
  private _size = 0;
  private _droppedCount = 0;

  constructor(capacity: number, overflowPolicy: OverflowPolicy = 'reject') {
    if (!Number.isSafeInteger(capacity) || capacity < 1 || capacity > MAX_CAPACITY) {
      throw new Error('capacity must be an integer between 1 and 100,000');
    }
    if (overflowPolicy !== 'reject' && overflowPolicy !== 'overwrite') {
      throw new Error("overflowPolicy must be 'reject' or 'overwrite'");
    }
    this._capacity = capacity;
    this.overflowPolicy = overflowPolicy;
    this.buffer = new Array<number>(capacity).fill(0);
  }

  get size(): number {
    return this._size;
  }

  get capacity(): number {
    return this._capacity;
  }

  get droppedCount(): number {
    return this._droppedCount;
  }

  get isEmpty(): boolean {
    return this._size === 0;
  }

  get isFull(): boolean {
    return this._size === this._capacity;
  }

  enqueue(value: number): boolean {
    if (!Number.isSafeInteger(value)) {
      throw new Error('value must be a safe integer');
    }

    if (this._size === this._capacity) {
      this._droppedCount++;
      if (this.overflowPolicy === 'reject') {
        return false;
      }
      this.buffer[this.tail] = value;
      this.tail = (this.tail + 1) % this._capacity;
      this.head = (this.head + 1) % this._capacity;
      return true;
    }

    this.buffer[this.tail] = value;
    this.tail = (this.tail + 1) % this._capacity;
    this._size++;
    return true;
  }

  dequeue(): number | null {
    if (this._size === 0) {
      return null;
    }
    const value = this.buffer[this.head];
    this.head = (this.head + 1) % this._capacity;
    this._size--;
    return value;
  }

  peek(): number | null {
    return this._size === 0 ? null : this.buffer[this.head];
  }

  snapshot(): number[] {
    const out: number[] = [];
    for (let i = 0; i < this._size; i++) {
      out.push(this.buffer[(this.head + i) % this._capacity]);
    }
    return out;
  }
}
