Implement `VirtualMachines.ExecuteStackVm` and `VirtualMachines.ExecuteRegisterVm` in C#:

- **`StackVmResult ExecuteStackVm(IReadOnlyList<StackInstr> instructions, StackVmConfig config)`**:
  - `StackInstr(string Op, int Value = 0, int Slot = 0, int Target = 0)`, `StackVmConfig(int LocalCount, int MaxSteps)` (`LocalCount` `1..32`, `MaxSteps` `1..100,000`).
  - Opcodes: `"PUSH"`, `"LOAD"`, `"STORE"`, `"ADD"`, `"SUB"` (left minus right: second-popped minus top-popped), `"MUL"`, `"JZ"`, `"JMP"`, `"HALT"` (returns top of stack or `0` if empty).
  - Track `Steps`, `StackOps` (+1 per push or pop), `MaxStackDepth`, and `Locals`. Reject empty programs, bad slots/targets, underflow, falling off end without `HALT`, or exceeding `MaxSteps`.

- **`RegVmResult ExecuteRegisterVm(IReadOnlyList<RegInstr> instructions, RegVmConfig config)`**:
  - `RegInstr(string Op, int Dst = 0, int Src1 = 0, int Src2 = 0, int Reg = 0, int Value = 0, int Target = 0)`, `RegVmConfig(int RegisterCount, int MaxSteps)` (`RegisterCount` `1..32`, `MaxSteps` `1..100,000`).
  - Opcodes: `"MOVI"`, `"ADD"`, `"SUB"`, `"MUL"`, `"JZ"`, `"JMP"`, `"HALT"` (returns `Registers[Reg]`).
  - Track `Steps`, `RegisterWrites`, and `Registers`.
