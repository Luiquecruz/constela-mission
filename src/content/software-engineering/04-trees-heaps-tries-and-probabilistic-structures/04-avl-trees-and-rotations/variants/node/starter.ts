export type RotationKind = 'left' | 'right';

export interface AvlInsertResult {
  inserted: boolean;
  rotations: RotationKind[];
}

export class AvlTree {
  get size(): number {
    return 0;
  }

  insert(key: number): AvlInsertResult {
    // TODO: validate safe integer key, insert, rebalance via LL/RR/LR/RL rotations, and return rotations
    void key;
    return { inserted: false, rotations: [] };
  }

  contains(key: number): boolean {
    // TODO: validate key and search BST
    void key;
    return false;
  }

  inOrder(): number[] {
    // TODO: return keys in ascending sorted order
    return [];
  }

  height(): number {
    // TODO: return 0 when empty or cached root height
    return 0;
  }

  isBalanced(): boolean {
    // TODO: verify every node satisfies |height(left) - height(right)| <= 1
    return true;
  }
}
