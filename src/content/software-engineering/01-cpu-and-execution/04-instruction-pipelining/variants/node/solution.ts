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

function minConsumerIssue(producerKind: string, producerIssue: number, forwarding: boolean): number {
  if (!forwarding) {
    return producerIssue + 3;
  }
  return producerKind === 'LOAD' ? producerIssue + 2 : producerIssue + 1;
}

export function schedulePipeline(instructions: PipeInstruction[], forwarding: boolean): ScheduleResult {
  if (instructions.length === 0) {
    return { totalCycles: 0, stalls: 0, cpi: 0 };
  }

  const issueCycles: number[] = [];
  for (let i = 0; i < instructions.length; i += 1) {
    let issue = i === 0 ? 1 : issueCycles[i - 1] + 1;
    const sources = instructions[i].sources;
    for (let j = 0; j < i; j += 1) {
      const producer = instructions[j];
      if (producer.dst !== null && sources.includes(producer.dst)) {
        issue = Math.max(issue, minConsumerIssue(producer.kind, issueCycles[j], forwarding));
      }
    }
    issueCycles.push(issue);
  }

  const lastIssue = issueCycles[issueCycles.length - 1];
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
