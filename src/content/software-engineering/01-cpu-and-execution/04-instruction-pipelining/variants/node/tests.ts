test('runs independent instructions with zero stalls', () => {
  const independent = [
    { kind: 'ALU', dst: 'R0', sources: [] },
    { kind: 'ALU', dst: 'R1', sources: [] },
    { kind: 'ALU', dst: 'R2', sources: [] },
    { kind: 'ALU', dst: 'R3', sources: [] },
  ];
  expect(mod.schedulePipeline(independent, false)).toEqual({ totalCycles: 7, stalls: 0, cpi: 1.75 });
  expect(mod.schedulePipeline(independent, true)).toEqual({ totalCycles: 7, stalls: 0, cpi: 1.75 });
});

// beginner mistake: ignoring RAW dependencies and assuming instructions always issue one per cycle
test('inserts data hazard stalls when forwarding is disabled', () => {
  const distanceOne = [
    { kind: 'ALU', dst: 'R1', sources: [] },
    { kind: 'ALU', dst: 'R2', sources: ['R1'] },
  ];
  expect(mod.schedulePipeline(distanceOne, false)).toEqual({ totalCycles: 7, stalls: 2, cpi: 3.5 });

  const distanceTwo = [
    { kind: 'ALU', dst: 'R1', sources: [] },
    { kind: 'ALU', dst: 'R3', sources: [] },
    { kind: 'ALU', dst: 'R2', sources: ['R1'] },
  ];
  const d2 = mod.schedulePipeline(distanceTwo, false);
  expect(d2.totalCycles).toBe(7);
  expect(d2.stalls).toBe(1);
  expect(d2.cpi).toBeCloseTo(7 / 3, 6);

  const chain = [
    { kind: 'ALU', dst: 'R1', sources: [] },
    { kind: 'ALU', dst: 'R2', sources: ['R1'] },
    { kind: 'ALU', dst: 'R3', sources: ['R2'] },
  ];
  const chained = mod.schedulePipeline(chain, false);
  expect(chained.totalCycles).toBe(10);
  expect(chained.stalls).toBe(4);
});

test('eliminates arithmetic hazard stalls when forwarding is enabled', () => {
  const chain = [
    { kind: 'ALU', dst: 'R1', sources: [] },
    { kind: 'ALU', dst: 'R2', sources: ['R1'] },
    { kind: 'ALU', dst: 'R3', sources: ['R2', 'R1'] },
    { kind: 'ALU', dst: 'R3', sources: ['R3', 'R0'] },
  ];
  const result = mod.schedulePipeline(chain, true);
  expect(result.totalCycles).toBe(7);
  expect(result.stalls).toBe(0);
  expect(result.cpi).toBeCloseTo(1.75, 6);
});

test('keeps a single load-use stall even with forwarding enabled', () => {
  const immediateUse = [
    { kind: 'LOAD', dst: 'R1', sources: [] },
    { kind: 'ALU', dst: 'R2', sources: ['R1'] },
  ];
  expect(mod.schedulePipeline(immediateUse, true)).toEqual({ totalCycles: 6, stalls: 1, cpi: 3 });

  const reordered = [
    { kind: 'LOAD', dst: 'R1', sources: [] },
    { kind: 'ALU', dst: 'R3', sources: [] },
    { kind: 'ALU', dst: 'R2', sources: ['R1'] },
  ];
  expect(mod.schedulePipeline(reordered, true)).toEqual({ totalCycles: 6, stalls: 0, cpi: 2 });
});

test('handles empty instruction streams cleanly', () => {
  expect(mod.schedulePipeline([], false)).toEqual({ totalCycles: 0, stalls: 0, cpi: 0 });
  expect(mod.schedulePipeline([], true)).toEqual({ totalCycles: 0, stalls: 0, cpi: 0 });
});
