export interface BloomParams {
  bitCount: number;
  hashCount: number;
}

export class BloomFilter {
  constructor(bitCount: number, hashCount: number) {
    // TODO: validate bitCount (8..1_000_000) and hashCount (1..16) and allocate packed Uint8Array
    void bitCount;
    void hashCount;
  }

  add(key: string): void {
    // TODO: set all hashCount double-hashed probe bits and update counters
    void key;
  }

  mightContain(key: string): boolean {
    // TODO: return true ONLY when all hashCount probe bits are 1
    void key;
    return false;
  }

  fillRatio(): number {
    // TODO: return setBits / bitCount
    return 0;
  }

  estimatedFalsePositiveRate(): number {
    // TODO: return (1 - exp(-k * insertedCount / m))^k (or 0 when empty)
    return 0;
  }
}

export function optimalBloomParams(expectedItems: number, targetFpRate: number): BloomParams {
  // TODO: validate inputs and return optimal { bitCount, hashCount }
  void expectedItems;
  void targetFpRate;
  return { bitCount: 8, hashCount: 1 };
}
