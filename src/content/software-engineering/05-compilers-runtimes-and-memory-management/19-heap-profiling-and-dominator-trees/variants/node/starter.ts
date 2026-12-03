export interface SnapshotNodeInput {
  id: string;
  sizeBytes: number;
  refs: string[];
}

export interface HeapSnapshot {
  roots: string[];
  nodes: SnapshotNodeInput[];
}

export interface DominatorNodeReport {
  id: string;
  shallowBytes: number;
  retainedBytes: number;
  immediateDominator: string | null;
}

export interface HeapAnalysisResult {
  reachableCount: number;
  totalReachableBytes: number;
  nodes: DominatorNodeReport[];
}

export function analyzeHeapSnapshot(_snapshot: HeapSnapshot): HeapAnalysisResult {
  throw new Error('Not implemented');
}
