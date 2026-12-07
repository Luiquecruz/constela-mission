export type ProbingStrategy = 'linear' | 'robin-hood';

export interface InsertResult {
  probes: number;
  swaps: number;
}

export interface LookupResult {
  found: boolean;
  value: string | null;
  probes: number;
}

export interface TableStats {
  size: number;
  capacity: number;
  tombstones: number;
  maxProbeDistance: number;
}

type Slot =
  | { kind: 'tombstone' }
  | { kind: 'occupied'; key: string; value: string; psl: number };

const MAX_CAPACITY = 100_000;
const encoder = new TextEncoder();

function defaultFnv1a32(key: string): number {
  let hash = 0x811c9dc5;
  const bytes = encoder.encode(key);
  for (let i = 0; i < bytes.length; i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

export class OpenAddressingTable {
  private readonly capacity: number;
  private readonly strategy: ProbingStrategy;
  private readonly hashFn: (key: string) => number;
  private readonly slots = new Map<number, Slot>();
  private size = 0;
  private tombstones = 0;
  private hasReusedTombstone = false;

  constructor(
    capacity: number,
    strategy: ProbingStrategy = 'linear',
    hashFn?: (key: string) => number,
  ) {
    if (!Number.isSafeInteger(capacity) || capacity < 1 || capacity > MAX_CAPACITY) {
      throw new Error('capacity must be an integer between 1 and 100,000');
    }
    if (strategy !== 'linear' && strategy !== 'robin-hood') {
      throw new Error("strategy must be 'linear' or 'robin-hood'");
    }
    if (hashFn !== undefined && typeof hashFn !== 'function') {
      throw new Error('hashFn must be a function');
    }
    this.capacity = capacity;
    this.strategy = strategy;
    this.hashFn = hashFn ?? defaultFnv1a32;
  }

  private homeIndex(key: string): number {
    if (typeof key !== 'string') {
      throw new Error('key must be a string');
    }
    const raw = this.hashFn(key);
    if (!Number.isFinite(raw)) {
      throw new Error('hashFn must return a finite number');
    }
    return (raw >>> 0) % this.capacity;
  }

  private probeExisting(key: string): {
    found: boolean;
    slotIndex: number;
    probes: number;
    firstTombstone: number | null;
    stopIndex: number;
  } {
    const home = this.homeIndex(key);
    let firstTombstone: number | null = null;

    for (let dist = 0; dist < this.capacity; dist++) {
      const idx = (home + dist) % this.capacity;
      const slot = this.slots.get(idx);
      const probes = dist + 1;

      if (!slot) {
        return { found: false, slotIndex: idx, probes, firstTombstone, stopIndex: idx };
      }
      if (slot.kind === 'tombstone') {
        if (firstTombstone === null) {
          firstTombstone = idx;
        }
        continue;
      }
      if (slot.key === key) {
        return { found: true, slotIndex: idx, probes, firstTombstone, stopIndex: idx };
      }
      if (this.strategy === 'robin-hood' && !this.hasReusedTombstone && slot.psl < dist) {
        return { found: false, slotIndex: idx, probes, firstTombstone, stopIndex: idx };
      }
    }

    return {
      found: false,
      slotIndex: -1,
      probes: this.capacity,
      firstTombstone,
      stopIndex: -1,
    };
  }

  insert(key: string, value: string): InsertResult {
    if (typeof value !== 'string') {
      throw new Error('value must be a string');
    }

    const search = this.probeExisting(key);
    if (search.found) {
      const existing = this.slots.get(search.slotIndex)!;
      if (existing.kind === 'occupied') {
        existing.value = value;
      }
      return { probes: search.probes, swaps: 0 };
    }

    if (this.size === this.capacity) {
      throw new Error('hash table is full');
    }

    if (this.strategy === 'linear') {
      const target = search.firstTombstone !== null ? search.firstTombstone : search.stopIndex;
      const home = this.homeIndex(key);
      const psl = (target - home + this.capacity) % this.capacity;
      const targetSlot = this.slots.get(target);
      if (targetSlot && targetSlot.kind === 'tombstone') {
        this.tombstones--;
      }
      this.slots.set(target, { kind: 'occupied', key, value, psl });
      this.size++;
      return { probes: search.probes, swaps: 0 };
    }

    let curKey = key;
    let curValue = value;
    let curDist = 0;
    let curIdx = this.homeIndex(key);
    let probes = 0;
    let swaps = 0;

    for (let step = 0; step < this.capacity; step++) {
      probes++;
      const slot = this.slots.get(curIdx);
      if (!slot || slot.kind === 'tombstone') {
        if (slot && slot.kind === 'tombstone') {
          this.tombstones--;
          this.hasReusedTombstone = true;
        }
        this.slots.set(curIdx, { kind: 'occupied', key: curKey, value: curValue, psl: curDist });
        this.size++;
        return { probes, swaps };
      }

      if (slot.psl < curDist) {
        const displacedKey = slot.key;
        const displacedValue = slot.value;
        const displacedPsl = slot.psl;
        this.slots.set(curIdx, { kind: 'occupied', key: curKey, value: curValue, psl: curDist });
        curKey = displacedKey;
        curValue = displacedValue;
        curDist = displacedPsl + 1;
        swaps++;
      } else {
        curDist++;
      }

      curIdx = (curIdx + 1) % this.capacity;
    }

    throw new Error('unable to insert entry');
  }

  get(key: string): LookupResult {
    const search = this.probeExisting(key);
    if (!search.found) {
      return { found: false, value: null, probes: search.probes };
    }
    const slot = this.slots.get(search.slotIndex);
    return {
      found: true,
      value: slot && slot.kind === 'occupied' ? slot.value : null,
      probes: search.probes,
    };
  }

  delete(key: string): boolean {
    const search = this.probeExisting(key);
    if (!search.found) {
      return false;
    }
    this.slots.set(search.slotIndex, { kind: 'tombstone' });
    this.tombstones++;
    this.size--;
    return true;
  }

  stats(): TableStats {
    let maxProbeDistance = 0;
    for (const slot of this.slots.values()) {
      if (slot.kind === 'occupied' && slot.psl > maxProbeDistance) {
        maxProbeDistance = slot.psl;
      }
    }
    return {
      size: this.size,
      capacity: this.capacity,
      tombstones: this.tombstones,
      maxProbeDistance,
    };
  }
}
