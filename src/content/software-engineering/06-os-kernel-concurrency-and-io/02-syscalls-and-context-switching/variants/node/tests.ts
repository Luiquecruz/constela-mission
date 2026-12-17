const baseConfig = {
  modeSwitchNs: 150,
  contextSwitchNs: 2000,
  cacheRefillPenaltyNs: 3000,
  perByteCopyNs: 0.5,
  batchBufferBytes: 256,
  maxPendingOps: 4,
};

test('reduces mode switches and latency by coalescing small writes into buffered syscalls', () => {
  const requests = Array.from({ length: 8 }, () => ({ bytes: 64, forcesContextSwitch: false }));
  const res = mod.simulateSyscallWorkload(baseConfig, requests);

  expect(res.totalBytes).toBe(512);
  expect(res.unbuffered).toEqual({
    syscalls: 8,
    contextSwitches: 0,
    totalLatencyNs: 2656,
  });
  expect(res.batched).toEqual({
    syscalls: 2,
    contextSwitches: 0,
    totalLatencyNs: 856,
  });
  expect(res.syscallReductionRatio).toBeCloseTo(4, 9);
  expect(res.latencySpeedupRatio).toBeCloseTo(2656 / 856, 9);
});

// beginner mistake: forgetting to flush trailing buffered bytes at the end of the request stream
test('flushes trailing partial batches cleanly at the end of the request stream', () => {
  const requests = [
    { bytes: 100, forcesContextSwitch: false },
    { bytes: 100, forcesContextSwitch: false },
    { bytes: 100, forcesContextSwitch: false }, // forces flush of first 200, buffers 100
  ];
  const res = mod.simulateSyscallWorkload(baseConfig, requests);

  expect(res.totalBytes).toBe(300);
  expect(res.batched).toEqual({
    syscalls: 2,
    contextSwitches: 0,
    totalLatencyNs: 750,
  });
});

test('charges context switch and cache refill penalties whenever a request blocks', () => {
  const requests = [
    { bytes: 64, forcesContextSwitch: false },
    { bytes: 64, forcesContextSwitch: false },
    { bytes: 128, forcesContextSwitch: true },
  ];
  const res = mod.simulateSyscallWorkload(baseConfig, requests);

  expect(res.unbuffered.syscalls).toBe(3);
  expect(res.unbuffered.contextSwitches).toBe(1);
  expect(res.batched.syscalls).toBe(2);
  expect(res.batched.contextSwitches).toBe(1);
  // Batched: batch(128 -> 300+64=364) + blocking(128 -> 300+64+2000+3000=5364) = 5728
  expect(res.batched.totalLatencyNs).toBeCloseTo(5728, 9);
});

test('handles empty streams cleanly and rejects invalid syscall configuration parameters', () => {
  expect(mod.simulateSyscallWorkload(baseConfig, [])).toEqual({
    totalBytes: 0,
    unbuffered: { syscalls: 0, contextSwitches: 0, totalLatencyNs: 0 },
    batched: { syscalls: 0, contextSwitches: 0, totalLatencyNs: 0 },
    syscallReductionRatio: 1,
    latencySpeedupRatio: 1,
  });

  expect(() => mod.simulateSyscallWorkload({ ...baseConfig, modeSwitchNs: 0 }, [])).toThrow();
  expect(() => mod.simulateSyscallWorkload({ ...baseConfig, batchBufferBytes: 0 }, [])).toThrow();
  expect(() =>
    mod.simulateSyscallWorkload(baseConfig, [{ bytes: 0, forcesContextSwitch: false }]),
  ).toThrow();
});
