export type RotationKind = 'left' | 'right';

export interface AvlInsertResult {
  inserted: boolean;
  rotations: RotationKind[];
}

interface AvlNode {
  key: number;
  height: number;
  left: AvlNode | null;
  right: AvlNode | null;
}

function heightOf(node: AvlNode | null): number {
  return node === null ? 0 : node.height;
}

function updateHeight(node: AvlNode): void {
  node.height = 1 + Math.max(heightOf(node.left), heightOf(node.right));
}

function balanceOf(node: AvlNode): number {
  return heightOf(node.left) - heightOf(node.right);
}

function rotateRight(y: AvlNode): AvlNode {
  const x = y.left!;
  const t2 = x.right;
  x.right = y;
  y.left = t2;
  updateHeight(y);
  updateHeight(x);
  return x;
}

function rotateLeft(x: AvlNode): AvlNode {
  const y = x.right!;
  const t2 = y.left;
  y.left = x;
  x.right = t2;
  updateHeight(x);
  updateHeight(y);
  return y;
}

export class AvlTree {
  private root: AvlNode | null = null;
  private _size = 0;

  get size(): number {
    return this._size;
  }

  insert(key: number): AvlInsertResult {
    if (!Number.isSafeInteger(key)) {
      throw new Error('key must be a safe integer');
    }
    const rotations: RotationKind[] = [];
    const insertedRef = { flag: false };
    this.root = this.insertNode(this.root, key, rotations, insertedRef);
    if (insertedRef.flag) {
      this._size++;
    }
    return { inserted: insertedRef.flag, rotations };
  }

  private insertNode(
    node: AvlNode | null,
    key: number,
    rotations: RotationKind[],
    insertedRef: { flag: boolean },
  ): AvlNode {
    if (node === null) {
      insertedRef.flag = true;
      return { key, height: 1, left: null, right: null };
    }
    if (key < node.key) {
      node.left = this.insertNode(node.left, key, rotations, insertedRef);
    } else if (key > node.key) {
      node.right = this.insertNode(node.right, key, rotations, insertedRef);
    } else {
      return node;
    }

    updateHeight(node);
    const balance = balanceOf(node);

    if (balance > 1 && key < node.left!.key) {
      rotations.push('right');
      return rotateRight(node);
    }
    if (balance < -1 && key > node.right!.key) {
      rotations.push('left');
      return rotateLeft(node);
    }
    if (balance > 1 && key > node.left!.key) {
      node.left = rotateLeft(node.left!);
      rotations.push('left', 'right');
      return rotateRight(node);
    }
    if (balance < -1 && key < node.right!.key) {
      node.right = rotateRight(node.right!);
      rotations.push('right', 'left');
      return rotateLeft(node);
    }

    return node;
  }

  contains(key: number): boolean {
    if (!Number.isSafeInteger(key)) {
      throw new Error('key must be a safe integer');
    }
    let cur = this.root;
    while (cur !== null) {
      if (key < cur.key) {
        cur = cur.left;
      } else if (key > cur.key) {
        cur = cur.right;
      } else {
        return true;
      }
    }
    return false;
  }

  inOrder(): number[] {
    const out: number[] = [];
    const visit = (node: AvlNode | null): void => {
      if (node === null) {
        return;
      }
      visit(node.left);
      out.push(node.key);
      visit(node.right);
    };
    visit(this.root);
    return out;
  }

  height(): number {
    return heightOf(this.root);
  }

  isBalanced(): boolean {
    const check = (node: AvlNode | null): boolean => {
      if (node === null) {
        return true;
      }
      if (Math.abs(balanceOf(node)) > 1) {
        return false;
      }
      return check(node.left) && check(node.right);
    };
    return check(this.root);
  }
}
