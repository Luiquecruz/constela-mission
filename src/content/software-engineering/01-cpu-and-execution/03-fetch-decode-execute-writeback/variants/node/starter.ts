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

    if (instruction.opcode === 'LOAD') {
      // TODO: validate dst register and finite immediate value before writing
      registers[instruction.dst as RegisterName] = instruction.value ?? 0;
      pc += 1;
    } else if (instruction.opcode === 'ADD') {
      // TODO: validate dst, srcA, and srcB register names
      registers[instruction.dst as RegisterName] =
        registers[instruction.srcA as RegisterName] + registers[instruction.srcB as RegisterName];
      pc += 1;
    } else if (instruction.opcode === 'SUB') {
      // TODO: validate dst, srcA, and srcB register names
      registers[instruction.dst as RegisterName] =
        registers[instruction.srcA as RegisterName] - registers[instruction.srcB as RegisterName];
      pc += 1;
    } else if (instruction.opcode === 'JZ') {
      // TODO: validate register & target bounds, and jump only when registers[srcA] === 0 (otherwise pc += 1)
      pc = instruction.target ?? pc + 1;
    } else if (instruction.opcode === 'HALT') {
      break;
    } else {
      // TODO: throw an Error for unknown opcodes
      pc += 1;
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
