Implement two deterministic bytecode virtual machines in TypeScript—a **Stack VM** (`executeStackVm`) and a **Register VM** (`executeRegisterVm`):

1. **`executeStackVm(instructions: StackInstruction[], config: { localCount: number; maxSteps: number }): StackVmResult`**:
   - Validate non-empty `instructions`, integer `localCount` (`1..32`), integer `maxSteps` (`1..100,000`).
   - Support instructions (`pc` starts at `0`, `locals` zero-initialized array of size `localCount`):
     - `{ op: 'PUSH', value }`: integer literal, push onto stack (`stackOps += 1`).
     - `{ op: 'LOAD', slot }`: validate `0 <= slot < localCount`, push `locals[slot]` (`stackOps += 1`).
     - `{ op: 'STORE', slot }`: validate stack non-empty and `0 <= slot < localCount`, pop top into `locals[slot]` (`stackOps += 1`).
     - `{ op: 'ADD' | 'SUB' | 'MUL' }`: pop `right` (top), pop `left` (next), push `left + right`, `left - right`, or `left * right` (`stackOps += 3`, throws on underflow).
     - `{ op: 'JZ', target }`: validate `0 <= target < instructions.length`, pop `cond` (`stackOps += 1`); jump to `target` if `cond === 0`, else `pc + 1`.
     - `{ op: 'JMP', target }`: validate `0 <= target < instructions.length`; set `pc = target`.
     - `{ op: 'HALT' }`: halt and set `result` to top of stack (`0` if stack empty).
   - Throw on step budget exceeded (`steps > maxSteps`), falling off instruction end without `HALT`, or unknown opcode.
   - Return `{ result, steps, stackOps, maxStackDepth, locals }`.

2. **`executeRegisterVm(instructions: RegisterInstruction[], config: { registerCount: number; maxSteps: number }): RegisterVmResult`**:
   - Validate non-empty `instructions`, integer `registerCount` (`1..32`), integer `maxSteps` (`1..100,000`).
   - Support instructions (`registers` zero-initialized):
     - `{ op: 'MOVI', dst, value }`: validate `dst` & integer `value`, set `registers[dst] = value`, `registerWrites += 1`.
     - `{ op: 'ADD' | 'SUB' | 'MUL', dst, src1, src2 }`: compute `registers[src1] (+|-|*) registers[src2]` into `registers[dst]`, `registerWrites += 1`.
     - `{ op: 'JZ', reg, target }`: jump to `target` if `registers[reg] === 0`.
     - `{ op: 'JMP', target }`: jump to `target`.
     - `{ op: 'HALT', reg? }`: return `registers[reg ?? 0]`.
   - Return `{ result, steps, registerWrites, registers }`.
