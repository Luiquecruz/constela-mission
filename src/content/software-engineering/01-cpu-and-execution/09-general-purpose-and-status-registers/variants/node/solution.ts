export type RegisterName = 'R0' | 'R1' | 'R2' | 'R3';

export interface RegInstruction {
  opcode: string;
  dst?: string;
  srcA?: string;
  srcB?: string;
  value?: number;
  target?: number;
}

export interface StatusFlags {
  zero: boolean;
  negative: boolean;
  carry: boolean;
  overflow: boolean;
}

export interface MachineResult {
  registers: Record<RegisterName, number>;
  flags: StatusFlags;
  steps: number;
}

const VALID_REGISTERS = new Set<string>(['R0', 'R1', 'R2', 'R3']);

function toSigned8(value: number): number {
  return ((value & 0xff) ^ 0x80) - 0x80;
}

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

function computeSubResult(a: number, b: number): { result: number; flags: StatusFlags } {
  const uA = a & 0xff;
  const uB = b & 0xff;
  const result = toSigned8(uA - uB);
  return {
    result,
    flags: {
      zero: result === 0,
      negative: result < 0,
      carry: uA < uB,
      overflow: (a >= 0 && b < 0 && result < 0) || (a < 0 && b >= 0 && result >= 0),
    },
  };
}

export function runRegisterMachine(program: RegInstruction[], maxSteps: number): MachineResult {
  const registers: Record<RegisterName, number> = { R0: 0, R1: 0, R2: 0, R3: 0 };
  let flags: StatusFlags = { zero: false, negative: false, carry: false, overflow: false };
  let pc = 0;
  let steps = 0;

  while (pc < program.length) {
    if (steps >= maxSteps) {
      throw new Error(`Step budget exceeded (${maxSteps})`);
    }
    const inst = program[pc];
    steps += 1;

    switch (inst.opcode) {
      case 'MOV': {
        const dst = requireRegister(inst.dst, 'dst');
        if (typeof inst.value !== 'number' || !Number.isInteger(inst.value)) {
          throw new Error(`Invalid immediate value for MOV: ${String(inst.value)}`);
        }
        registers[dst] = toSigned8(inst.value);
        pc += 1;
        break;
      }
      case 'ADD': {
        const dst = requireRegister(inst.dst, 'dst');
        const a = registers[requireRegister(inst.srcA, 'srcA')];
        const b = registers[requireRegister(inst.srcB, 'srcB')];
        const uA = a & 0xff;
        const uB = b & 0xff;
        const sum = uA + uB;
        const res = toSigned8(sum);
        flags = {
          zero: res === 0,
          negative: res < 0,
          carry: sum > 255,
          overflow: (a >= 0 && b >= 0 && res < 0) || (a < 0 && b < 0 && res >= 0),
        };
        registers[dst] = res;
        pc += 1;
        break;
      }
      case 'SUB': {
        const dst = requireRegister(inst.dst, 'dst');
        const a = registers[requireRegister(inst.srcA, 'srcA')];
        const b = registers[requireRegister(inst.srcB, 'srcB')];
        const sub = computeSubResult(a, b);
        flags = sub.flags;
        registers[dst] = sub.result;
        pc += 1;
        break;
      }
      case 'CMP': {
        const a = registers[requireRegister(inst.srcA, 'srcA')];
        const b = registers[requireRegister(inst.srcB, 'srcB')];
        flags = computeSubResult(a, b).flags;
        pc += 1;
        break;
      }
      case 'JEQ': {
        const target = requireTarget(inst.target, program.length);
        pc = flags.zero ? target : pc + 1;
        break;
      }
      case 'JLT': {
        const target = requireTarget(inst.target, program.length);
        pc = flags.negative !== flags.overflow ? target : pc + 1;
        break;
      }
      case 'HALT':
        return { registers, flags, steps };
      default:
        throw new Error(`Unknown opcode: ${inst.opcode}`);
    }
  }

  return { registers, flags, steps };
}

console.log(
  runRegisterMachine(
    [
      { opcode: 'MOV', dst: 'R0', value: 100 },
      { opcode: 'MOV', dst: 'R1', value: 50 },
      { opcode: 'ADD', dst: 'R2', srcA: 'R0', srcB: 'R1' },
      { opcode: 'HALT' },
    ],
    10,
  ),
);
