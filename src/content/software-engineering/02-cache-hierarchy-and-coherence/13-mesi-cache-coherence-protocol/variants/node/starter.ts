export type MesiState = 'M' | 'E' | 'S' | 'I';

export interface CoreOp {
  core: number;
  op: 'read' | 'write';
}

export interface MesiReport {
  states: MesiState[];
  invalidations: number;
  writebacks: number;
  busTransactions: number;
}

export function simulateMesi(coreCount: number, ops: CoreOp[]): MesiReport {
  // TODO: validate inputs and execute MESI state transitions across all cores
  void coreCount;
  void ops;
  return { states: [], invalidations: 0, writebacks: 0, busTransactions: 0 };
}
