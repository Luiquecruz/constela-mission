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

export function executeStackVm(
  _instructions: StackInstruction[],
  _config: StackVmConfig,
): StackVmResult {
  throw new Error('Not implemented');
}

export function executeRegisterVm(
  _instructions: RegisterInstruction[],
  _config: RegisterVmConfig,
): RegisterVmResult {
  throw new Error('Not implemented');
}
