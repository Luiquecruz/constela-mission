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

export class RadixTree {
  insert(key: string, value: string): void {
    // TODO: validate inputs and insert with partial-prefix edge splitting
    void key;
    void value;
  }

  get(key: string): RadixLookupResult {
    // TODO: walk compressed edges and verify exact terminal match
    void key;
    return { found: false, value: null };
  }

  longestPrefixMatch(path: string): PrefixMatchResult {
    // TODO: walk full matching edges along path and return deepest terminal match
    void path;
    return { matchedKey: null, value: null };
  }

  delete(key: string): boolean {
    // TODO: remove terminal key, prune empty leaves, and merge single-child non-terminal chains
    void key;
    return false;
  }

  stats(): RadixStats {
    // TODO: return size, nodeCount (root=1), and count of edges with label.length > 1
    return { size: 0, nodeCount: 1, compressedEdges: 0 };
  }
}
