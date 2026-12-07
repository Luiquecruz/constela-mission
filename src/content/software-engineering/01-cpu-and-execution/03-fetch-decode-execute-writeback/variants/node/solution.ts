export type RegisterName = 'R0' | 'R1' | 'R2' | 'R3';

export interface Instruction {
  opcode: string;
  dst?: string;
  srcA?: string;
  srcB?: string;
  value?: number;
  target?: number;
}

export interface TraceEntry {
  pc: number;
  opcode: string;
}

export interface ExecutionResult {
  registers: Record<RegisterName, number>;
  cycles: number;
  trace: TraceEntry[];
}

const VALID_REGISTERS = new Set<string>(['R0', 'R1', 'R2', 'R3']);

function requireRegister(name: string | undefined, role: string): RegisterName {
  if (!name || !VALID_REGISTERS.has(name)) {
    throw new Error(`Invalid ${role} register: ${String(name)}`);
  }
  return name as RegisterName;
}

function requireTarget(target: number | undefined, programLength: number): number {
  if (typeof target !== 'number' || !Number.isInteger(target) || target < 0 || target >= programLength) {
    throw new Error(`Out-of-bounds jump target: ${String(target)}`);
  }
  return target;
}

export function executeProgram(program: Instruction[], maxCycles: number): ExecutionResult {
  const registers: Record<RegisterName, number> = { R0: 0, R1: 0, R2: 0, R3: 0 };
  let pc = 0;
  let cycles = 0;
  const trace: TraceEntry[] = [];

  while (pc < program.length) {
    if (cycles >= maxCycles) {
      throw new Error(`Cycle limit exceeded (${maxCycles})`);
    }
    const instruction = program[pc];
    trace.push({ pc, opcode: instruction.opcode });
    cycles += 1;

    switch (instruction.opcode) {
      case 'LOAD': {
        const dst = requireRegister(instruction.dst, 'dst');
        if (typeof instruction.value !== 'number' || !Number.isFinite(instruction.value)) {
          throw new Error(`Invalid immediate value for LOAD: ${String(instruction.value)}`);
        }
        registers[dst] = instruction.value;
        pc += 1;
        break;
      }
      case 'ADD': {
        const dst = requireRegister(instruction.dst, 'dst');
        const srcA = requireRegister(instruction.srcA, 'srcA');
        const srcB = requireRegister(instruction.srcB, 'srcB');
        registers[dst] = registers[srcA] + registers[srcB];
        pc += 1;
        break;
      }
      case 'SUB': {
        const dst = requireRegister(instruction.dst, 'dst');
        const srcA = requireRegister(instruction.srcA, 'srcA');
        const srcB = requireRegister(instruction.srcB, 'srcB');
        registers[dst] = registers[srcA] - registers[srcB];
        pc += 1;
        break;
      }
      case 'JZ': {
        const srcA = requireRegister(instruction.srcA, 'srcA');
        const target = requireTarget(instruction.target, program.length);
        pc = registers[srcA] === 0 ? target : pc + 1;
        break;
      }
      case 'HALT':
        return { registers, cycles, trace };
      default:
        throw new Error(`Unknown opcode: ${instruction.opcode}`);
    }
  }

  return { registers, cycles, trace };
}

console.log(
  executeProgram(
    [
      { opcode: 'LOAD', dst: 'R0', value: 10 },
      { opcode: 'LOAD', dst: 'R1', value: 4 },
      { opcode: 'SUB', dst: 'R2', srcA: 'R0', srcB: 'R1' },
      { opcode: 'HALT' },
    ],
    20,
  ),
);
