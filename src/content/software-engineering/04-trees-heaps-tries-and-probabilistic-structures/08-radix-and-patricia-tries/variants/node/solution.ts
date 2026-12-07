export interface RadixLookupResult {
  found: boolean;
  value: string | null;
}

export interface PrefixMatchResult {
  matchedKey: string | null;
  value: string | null;
}

export interface RadixStats {
  size: number;
  nodeCount: number;
  compressedEdges: number;
}

interface RadixNode {
  label: string;
  children: Map<string, RadixNode>;
  isTerminal: boolean;
  value: string | null;
}

function createNode(label: string, isTerminal = false, value: string | null = null): RadixNode {
  return { label, children: new Map(), isTerminal, value };
}

function commonPrefixLength(a: string, b: string): number {
  const limit = Math.min(a.length, b.length);
  let idx = 0;
  while (idx < limit && a[idx] === b[idx]) {
    idx++;
  }
  return idx;
}

export class RadixTree {
  private readonly root: RadixNode = createNode('');
  private _size = 0;
  private _nodeCount = 1;

  insert(key: string, value: string): void {
    if (typeof key !== 'string' || key.length === 0) {
      throw new Error('key must be a non-empty string');
    }
    if (typeof value !== 'string') {
      throw new Error('value must be a string');
    }

    let cur = this.root;
    let remaining = key;

    while (remaining.length > 0) {
      const edge = cur.children.get(remaining[0]);
      if (!edge) {
        cur.children.set(remaining[0], createNode(remaining, true, value));
        this._nodeCount++;
        this._size++;
        return;
      }

      const common = commonPrefixLength(remaining, edge.label);
      if (common === edge.label.length) {
        if (common === remaining.length) {
          if (!edge.isTerminal) {
            edge.isTerminal = true;
            this._size++;
          }
          edge.value = value;
          return;
        }
        cur = edge;
        remaining = remaining.slice(common);
      } else {
        const splitNode = createNode(edge.label.slice(0, common));
        this._nodeCount++;
        cur.children.set(splitNode.label[0], splitNode);

        edge.label = edge.label.slice(common);
        splitNode.children.set(edge.label[0], edge);

        if (common === remaining.length) {
          splitNode.isTerminal = true;
          splitNode.value = value;
          this._size++;
        } else {
          const tailNode = createNode(remaining.slice(common), true, value);
          this._nodeCount++;
          splitNode.children.set(tailNode.label[0], tailNode);
          this._size++;
        }
        return;
      }
    }
  }

  get(key: string): RadixLookupResult {
    if (typeof key !== 'string' || key.length === 0) {
      throw new Error('key must be a non-empty string');
    }

    let cur = this.root;
    let offset = 0;

    while (offset < key.length) {
      const edge = cur.children.get(key[offset]);
      if (!edge || !key.startsWith(edge.label, offset)) {
        return { found: false, value: null };
      }
      offset += edge.label.length;
      cur = edge;
    }

    return cur.isTerminal ? { found: true, value: cur.value } : { found: false, value: null };
  }

  longestPrefixMatch(path: string): PrefixMatchResult {
    if (typeof path !== 'string') {
      throw new Error('path must be a string');
    }

    let cur = this.root;
    let offset = 0;
    let built = '';
    let matchedKey: string | null = null;
    let value: string | null = null;

    while (offset < path.length) {
      const edge = cur.children.get(path[offset]);
      if (!edge || !path.startsWith(edge.label, offset)) {
        break;
      }
      offset += edge.label.length;
      built += edge.label;
      cur = edge;
      if (cur.isTerminal) {
        matchedKey = built;
        value = cur.value;
      }
    }

    return { matchedKey, value };
  }

  delete(key: string): boolean {
    if (typeof key !== 'string' || key.length === 0) {
      throw new Error('key must be a non-empty string');
    }

    const trail: Array<{ parent: RadixNode; node: RadixNode }> = [];
    let cur = this.root;
    let offset = 0;

    while (offset < key.length) {
      const edge = cur.children.get(key[offset]);
      if (!edge || !key.startsWith(edge.label, offset)) {
        return false;
      }
      trail.push({ parent: cur, node: edge });
      offset += edge.label.length;
      cur = edge;
    }

    if (!cur.isTerminal) {
      return false;
    }
    cur.isTerminal = false;
    cur.value = null;
    this._size--;

    for (let i = trail.length - 1; i >= 0; i--) {
      const { parent, node } = trail[i];
      if (!node.isTerminal && node.children.size === 0) {
        parent.children.delete(node.label[0]);
        this._nodeCount--;
      } else if (!node.isTerminal && node.children.size === 1) {
        const onlyChild = node.children.values().next().value!;
        onlyChild.label = node.label + onlyChild.label;
        parent.children.set(onlyChild.label[0], onlyChild);
        this._nodeCount--;
      } else {
        break;
      }
    }

    return true;
  }

  stats(): RadixStats {
    let compressedEdges = 0;
    const stack: RadixNode[] = [this.root];
    while (stack.length > 0) {
      const cur = stack.pop()!;
      for (const child of cur.children.values()) {
        if (child.label.length > 1) {
          compressedEdges++;
        }
        stack.push(child);
      }
    }
    return {
      size: this._size,
      nodeCount: this._nodeCount,
      compressedEdges,
    };
  }
}
