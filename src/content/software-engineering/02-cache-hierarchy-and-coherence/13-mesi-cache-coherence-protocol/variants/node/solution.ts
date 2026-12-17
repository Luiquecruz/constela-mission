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
  if (!Number.isSafeInteger(coreCount) || coreCount < 1) {
    throw new Error('coreCount must be a positive safe integer');
  }
  if (!Array.isArray(ops)) {
    throw new Error('ops must be an array');
  }

  const states: MesiState[] = Array.from({ length: coreCount }, () => 'I');
  let invalidations = 0;
  let writebacks = 0;
  let busTransactions = 0;

  for (let i = 0; i < ops.length; i++) {
    if (!(i in ops)) {
      throw new Error('ops must not be sparse');
    }
    const step = ops[i];
    if (!step || typeof step !== 'object') {
      throw new Error('each op must be an object');
    }
    const { core, op } = step;
    if (!Number.isSafeInteger(core) || core < 0 || core >= coreCount) {
      throw new Error('core index out of range');
    }
    if (op !== 'read' && op !== 'write') {
      throw new Error('op must be "read" or "write"');
    }

    const current = states[core];
    if (op === 'read') {
      if (current !== 'I') {
        continue;
      }
      busTransactions++;
      let hasPeer = false;
      for (let o = 0; o < coreCount; o++) {
        if (o === core || states[o] === 'I') {
          continue;
        }
        hasPeer = true;
        if (states[o] === 'M') {
          writebacks++;
          states[o] = 'S';
        } else if (states[o] === 'E') {
          states[o] = 'S';
        }
      }
      states[core] = hasPeer ? 'S' : 'E';
    } else {
      if (current === 'M') {
        continue;
      }
      if (current === 'E') {
        states[core] = 'M';
        continue;
      }
      busTransactions++;
      for (let o = 0; o < coreCount; o++) {
        if (o === core || states[o] === 'I') {
          continue;
        }
        if (states[o] === 'M') {
          writebacks++;
        }
        states[o] = 'I';
        invalidations++;
      }
      states[core] = 'M';
    }
  }

  return { states, invalidations, writebacks, busTransactions };
}
