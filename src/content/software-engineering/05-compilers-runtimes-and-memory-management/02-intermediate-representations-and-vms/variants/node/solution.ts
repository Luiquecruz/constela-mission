export type StackInstruction =
  | { op: 'PUSH'; value: number }
  | { op: 'LOAD'; slot: number }
  | { op: 'STORE'; slot: number }
  | { op: 'ADD' }
  | { op: 'SUB' }
  | { op: 'MUL' }
  | { op: 'JZ'; target: number }
  | { op: 'JMP'; target: number }
  | { op: 'HALT' };

export interface StackVmConfig {
  localCount: number;
  maxSteps: number;
}

export interface StackVmResult {
  result: number;
  steps: number;
  stackOps: number;
  maxStackDepth: number;
  locals: number[];
}

export type RegisterInstruction =
  | { op: 'MOVI'; dst: number; value: number }
  | { op: 'ADD'; dst: number; src1: number; src2: number }
  | { op: 'SUB'; dst: number; src1: number; src2: number }
  | { op: 'MUL'; dst: number; src1: number; src2: number }
  | { op: 'JZ'; reg: number; target: number }
  | { op: 'JMP'; target: number }
  | { op: 'HALT'; reg?: number };

export interface RegisterVmConfig {
  registerCount: number;
  maxSteps: number;
}

export interface RegisterVmResult {
  result: number;
  steps: number;
  registerWrites: number;
  registers: number[];
}

function assertBoundedInt(value: unknown, min: number, max: number, label: string): number {
  if (!Number.isSafeInteger(value) || (value as number) < min || (value as number) > max) {
    throw new Error(`${label} must be an integer between ${min} and ${max}`);
  }
  return value as number;
}

export function executeStackVm(
  instructions: StackInstruction[],
  config: StackVmConfig,
): StackVmResult {
  if (!Array.isArray(instructions) || instructions.length === 0) {
    throw new Error('instructions must be a non-empty array');
  }
  if (!config || typeof config !== 'object') {
    throw new Error('config must be an object');
  }
  const localCount = assertBoundedInt(config.localCount, 1, 32, 'localCount');
  const maxSteps = assertBoundedInt(config.maxSteps, 1, 100_000, 'maxSteps');

  const locals = new Array<number>(localCount).fill(0);
  const stack: number[] = [];
  let pc = 0;
  let steps = 0;
  let stackOps = 0;
  let maxStackDepth = 0;

  const pushVal = (v: number): void => {
    if (!Number.isSafeInteger(v)) {
      throw new Error('stack value overflowed safe integer range');
    }
    stack.push(v);
    stackOps++;
    if (stack.length > maxStackDepth) {
      maxStackDepth = stack.length;
    }
  };

  const popVal = (): number => {
    if (stack.length === 0) {
      throw new Error('stack underflow');
    }
    stackOps++;
    return stack.pop()!;
  };

  while (pc < instructions.length) {
    steps++;
    if (steps > maxSteps) {
      throw new Error('stack VM exceeded maxSteps limit');
    }

    const instr = instructions[pc];
    switch (instr.op) {
      case 'PUSH':
        if (!Number.isSafeInteger(instr.value)) {
          throw new Error('PUSH value must be a safe integer');
        }
        pushVal(instr.value);
        pc++;
        break;
      case 'LOAD': {
        const slot = assertBoundedInt(instr.slot, 0, localCount - 1, 'slot');
        pushVal(locals[slot]);
        pc++;
        break;
      }
      case 'STORE': {
        const slot = assertBoundedInt(instr.slot, 0, localCount - 1, 'slot');
        locals[slot] = popVal();
        pc++;
        break;
      }
      case 'ADD': {
        const right = popVal();
        const left = popVal();
        pushVal(left + right);
        pc++;
        break;
      }
      case 'SUB': {
        const right = popVal();
        const left = popVal();
        pushVal(left - right);
        pc++;
        break;
      }
      case 'MUL': {
        const right = popVal();
        const left = popVal();
        pushVal(left * right);
        pc++;
        break;
      }
      case 'JZ': {
        const target = assertBoundedInt(instr.target, 0, instructions.length - 1, 'target');
        const cond = popVal();
        pc = cond === 0 ? target : pc + 1;
        break;
      }
      case 'JMP':
        pc = assertBoundedInt(instr.target, 0, instructions.length - 1, 'target');
        break;
      case 'HALT':
        return {
          result: stack.length > 0 ? stack[stack.length - 1] : 0,
          steps,
          stackOps,
          maxStackDepth,
          locals,
        };
      default:
        throw new Error('unknown stack VM opcode');
    }
  }

  throw new Error('stack VM terminated without HALT instruction');
}

export function executeRegisterVm(
  instructions: RegisterInstruction[],
  config: RegisterVmConfig,
): RegisterVmResult {
  if (!Array.isArray(instructions) || instructions.length === 0) {
    throw new Error('instructions must be a non-empty array');
  }
  if (!config || typeof config !== 'object') {
    throw new Error('config must be an object');
  }
  const registerCount = assertBoundedInt(config.registerCount, 1, 32, 'registerCount');
  const maxSteps = assertBoundedInt(config.maxSteps, 1, 100_000, 'maxSteps');

  const registers = new Array<number>(registerCount).fill(0);
  let pc = 0;
  let steps = 0;
  let registerWrites = 0;

  const checkReg = (idx: unknown): number => assertBoundedInt(idx, 0, registerCount - 1, 'reg');

  while (pc < instructions.length) {
    steps++;
    if (steps > maxSteps) {
      throw new Error('register VM exceeded maxSteps limit');
    }

    const instr = instructions[pc];
    switch (instr.op) {
      case 'MOVI': {
        const dst = checkReg(instr.dst);
        if (!Number.isSafeInteger(instr.value)) {
          throw new Error('MOVI value must be a safe integer');
        }
        registers[dst] = instr.value;
        registerWrites++;
        pc++;
        break;
      }
      case 'ADD':
      case 'SUB':
      case 'MUL': {
        const dst = checkReg(instr.dst);
        const a = registers[checkReg(instr.src1)];
        const b = registers[checkReg(instr.src2)];
        const next = instr.op === 'ADD' ? a + b : instr.op === 'SUB' ? a - b : a * b;
        if (!Number.isSafeInteger(next)) {
          throw new Error('register arithmetic overflowed safe integer range');
        }
        registers[dst] = next;
        registerWrites++;
        pc++;
        break;
      }
      case 'JZ': {
        const reg = checkReg(instr.reg);
        const target = assertBoundedInt(instr.target, 0, instructions.length - 1, 'target');
        pc = registers[reg] === 0 ? target : pc + 1;
        break;
      }
      case 'JMP':
        pc = assertBoundedInt(instr.target, 0, instructions.length - 1, 'target');
        break;
      case 'HALT': {
        const outReg = instr.reg === undefined ? 0 : checkReg(instr.reg);
        return {
          result: registers[outReg],
          steps,
          registerWrites,
          registers,
        };
      }
      default:
        throw new Error('unknown register VM opcode');
    }
  }

  throw new Error('register VM terminated without HALT instruction');
}
