export interface TrieLookupResult {
  found: boolean;
  value: string | null;
}

export class PrefixTrie {
  get size(): number {
    return 0;
  }

  get nodeCount(): number {
    return 1;
  }

  insert(word: string, value: string): void {
    // TODO: validate non-empty word and string value, create path, mark terminal, update size/nodeCount
    void word;
    void value;
  }

  search(word: string): TrieLookupResult {
    // TODO: match path AND check terminal marker before returning found
    void word;
    return { found: false, value: null };
  }

  startsWith(prefix: string): boolean {
    // TODO: return true if trie is non-empty and prefix path exists
    void prefix;
    return false;
  }

  autocomplete(prefix: string, limit = 10): string[] {
    // TODO: collect up to limit matching keys in ordinal lexicographical order
    void prefix;
    void limit;
    return [];
  }

  delete(word: string): boolean {
    // TODO: clear terminal state and prune orphaned nodes back toward root
    void word;
    return false;
  }
}
