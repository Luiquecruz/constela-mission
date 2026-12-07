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

function toSigned8(value: number): number {
  return ((value & 0xff) ^ 0x80) - 0x80;
}

export function runRegisterMachine(program: RegInstruction[], maxSteps: number): MachineResult {
  const registers: Record<RegisterName, number> = { R0: 0, R1: 0, R2: 0, R3: 0 };
  const flags: StatusFlags = { zero: false, negative: false, carry: false, overflow: false };
  let pc = 0;
  let steps = 0;

  while (pc < program.length) {
    if (steps >= maxSteps) {
      throw new Error(`Step budget exceeded (${maxSteps})`);
    }
    const inst = program[pc];
    steps += 1;

    if (inst.opcode === 'MOV') {
      // TODO: validate dst register and integer value
      registers[inst.dst as RegisterName] = toSigned8(inst.value ?? 0);
      pc += 1;
    } else if (inst.opcode === 'ADD') {
      // TODO: validate registers and set carry and overflow flags accurately
      const res = toSigned8(
        registers[inst.srcA as RegisterName] + registers[inst.srcB as RegisterName],
      );
      flags.zero = res === 0;
      flags.negative = res < 0;
      registers[inst.dst as RegisterName] = res;
      pc += 1;
    } else if (inst.opcode === 'SUB') {
      // TODO: validate registers and set carry (uA < uB) and overflow flags accurately
      const res = toSigned8(
        registers[inst.srcA as RegisterName] - registers[inst.srcB as RegisterName],
      );
      flags.zero = res === 0;
      flags.negative = res < 0;
      registers[inst.dst as RegisterName] = res;
      pc += 1;
    } else if (inst.opcode === 'CMP') {
      // TODO: compute SUB flags without modifying registers
      pc += 1;
    } else if (inst.opcode === 'JEQ') {
      // TODO: validate target bounds unconditionally
      pc = flags.zero ? (inst.target ?? pc + 1) : pc + 1;
    } else if (inst.opcode === 'JLT') {
      // TODO: validate target bounds and branch on flags.negative !== flags.overflow
      pc = flags.negative ? (inst.target ?? pc + 1) : pc + 1;
    } else if (inst.opcode === 'HALT') {
      break;
    } else {
      // TODO: throw an Error on unknown opcodes
      pc += 1;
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
