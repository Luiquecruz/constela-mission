export interface PipeInstruction {
  kind: string;
  dst: string | null;
  sources: string[];
}

export interface ScheduleResult {
  totalCycles: number;
  stalls: number;
  cpi: number;
}

export function schedulePipeline(instructions: PipeInstruction[], forwarding: boolean): ScheduleResult {
  if (instructions.length === 0) {
    return { totalCycles: 0, stalls: 0, cpi: 0 };
  }

  // TODO: compute each instruction's issue cycle accounting for RAW dependencies and forwarding
  const lastIssue = instructions.length;
  const totalCycles = lastIssue + 3;
  const stalls = lastIssue - instructions.length;
  return {
    totalCycles,
    stalls,
    cpi: totalCycles / instructions.length,
  };
}

console.log(
  schedulePipeline(
    [
      { kind: 'LOAD', dst: 'R1', sources: [] },
      { kind: 'ALU', dst: 'R2', sources: ['R1', 'R0'] },
    ],
    true,
  ),
);
