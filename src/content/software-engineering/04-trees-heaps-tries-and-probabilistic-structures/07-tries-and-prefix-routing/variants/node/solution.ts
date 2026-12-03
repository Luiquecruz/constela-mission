export interface TrieLookupResult {
  found: boolean;
  value: string | null;
}

interface TrieNode {
  children: Map<string, TrieNode>;
  isTerminal: boolean;
  value: string | null;
}

function createNode(): TrieNode {
  return { children: new Map(), isTerminal: false, value: null };
}

function compareOrdinal(a: string, b: string): number {
  if (a < b) {
    return -1;
  }
  return a > b ? 1 : 0;
}

export class PrefixTrie {
  private readonly root: TrieNode = createNode();
  private _size = 0;
  private _nodeCount = 1;

  get size(): number {
    return this._size;
  }

  get nodeCount(): number {
    return this._nodeCount;
  }

  private walkPath(text: string): TrieNode | null {
    let cur = this.root;
    for (let i = 0; i < text.length; i++) {
      const next = cur.children.get(text[i]);
      if (!next) {
        return null;
      }
      cur = next;
    }
    return cur;
  }

  insert(word: string, value: string): void {
    if (typeof word !== 'string' || word.length === 0) {
      throw new Error('word must be a non-empty string');
    }
    if (typeof value !== 'string') {
      throw new Error('value must be a string');
    }

    let cur = this.root;
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      let next = cur.children.get(ch);
      if (!next) {
        next = createNode();
        cur.children.set(ch, next);
        this._nodeCount++;
      }
      cur = next;
    }

    if (!cur.isTerminal) {
      cur.isTerminal = true;
      this._size++;
    }
    cur.value = value;
  }

  search(word: string): TrieLookupResult {
    if (typeof word !== 'string' || word.length === 0) {
      throw new Error('word must be a non-empty string');
    }
    const node = this.walkPath(word);
    if (!node || !node.isTerminal) {
      return { found: false, value: null };
    }
    return { found: true, value: node.value };
  }

  startsWith(prefix: string): boolean {
    if (typeof prefix !== 'string') {
      throw new Error('prefix must be a string');
    }
    if (this._size === 0) {
      return false;
    }
    return this.walkPath(prefix) !== null;
  }

  autocomplete(prefix: string, limit = 10): string[] {
    if (typeof prefix !== 'string') {
      throw new Error('prefix must be a string');
    }
    if (!Number.isSafeInteger(limit) || limit < 0) {
      throw new Error('limit must be a non-negative safe integer');
    }
    if (limit === 0 || this._size === 0) {
      return [];
    }

    const startNode = this.walkPath(prefix);
    if (!startNode) {
      return [];
    }

    const matches: string[] = [];
    const stack: Array<{ node: TrieNode; word: string }> = [{ node: startNode, word: prefix }];

    while (stack.length > 0 && matches.length < limit) {
      const { node, word } = stack.pop()!;
      if (node.isTerminal) {
        matches.push(word);
        if (matches.length === limit) {
          break;
        }
      }
      const keys = Array.from(node.children.keys()).sort(compareOrdinal);
      for (let i = keys.length - 1; i >= 0; i--) {
        const ch = keys[i];
        stack.push({ node: node.children.get(ch)!, word: word + ch });
      }
    }

    return matches;
  }

  delete(word: string): boolean {
    if (typeof word !== 'string' || word.length === 0) {
      throw new Error('word must be a non-empty string');
    }

    const trail: Array<{ parent: TrieNode; ch: string; node: TrieNode }> = [];
    let cur = this.root;
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      const next = cur.children.get(ch);
      if (!next) {
        return false;
      }
      trail.push({ parent: cur, ch, node: next });
      cur = next;
    }

    if (!cur.isTerminal) {
      return false;
    }
    cur.isTerminal = false;
    cur.value = null;
    this._size--;

    for (let i = trail.length - 1; i >= 0; i--) {
      const { parent, ch, node } = trail[i];
      if (!node.isTerminal && node.children.size === 0) {
        parent.children.delete(ch);
        this._nodeCount--;
      } else {
        break;
      }
    }
    return true;
  }
}
