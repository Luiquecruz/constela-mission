const defaultConfig = {
  minGrowthTicks: 2,
  minNetGrowthBytes: 200,
  minRetainedSlopeBytesPerTick: 10,
};

test('detects steadily growing retained objects and identifies the leaking tag and retainer', () => {
  const report = mod.analyzeMemoryTraffic(
    [
      {
        tick: 0,
        roots: ['bus'],
        nodes: [
          { id: 'bus', tag: 'EventBus', sizeBytes: 50, refs: ['l1'] },
          { id: 'l1', tag: 'Listener', sizeBytes: 100, refs: [] },
        ],
      },
      {
        tick: 10,
        roots: ['bus'],
        nodes: [
          { id: 'bus', tag: 'EventBus', sizeBytes: 50, refs: ['l1', 'l2'] },
          { id: 'l1', tag: 'Listener', sizeBytes: 100, refs: [] },
          { id: 'l2', tag: 'Listener', sizeBytes: 200, refs: [] },
        ],
      },
      {
        tick: 20,
        roots: ['bus'],
        nodes: [
          { id: 'bus', tag: 'EventBus', sizeBytes: 50, refs: ['l1', 'l2', 'l3'] },
          { id: 'l1', tag: 'Listener', sizeBytes: 100, refs: [] },
          { id: 'l2', tag: 'Listener', sizeBytes: 200, refs: [] },
          { id: 'l3', tag: 'Listener', sizeBytes: 300, refs: [] },
        ],
      },
    ],
    defaultConfig,
  );

  expect(report.leakDetected).toBe(true);
  expect(report.netHeapGrowthBytes).toBe(500);
  expect(report.heapSlopeBytesPerTick).toBeCloseTo(25, 9);
  expect(report.consecutiveGrowthTicks).toBe(2);
  expect(report.suspectTags).toEqual([
    {
      tag: 'Listener',
      initialBytes: 100,
      finalBytes: 600,
      netGrowthBytes: 500,
      growthTicks: 2,
      slopeBytesPerTick: 25,
    },
  ]);
  expect(report.topRetainers[0]).toEqual({
    id: 'bus',
    tag: 'EventBus',
    finalShallowBytes: 50,
    finalRetainedBytes: 650,
    retainedGrowthBytes: 500,
  });
});

// beginner mistake: flagging large static caches by absolute size instead of sustained growth across snapshots
test('ignores large steady state caches that do not grow across snapshots', () => {
  const report = mod.analyzeMemoryTraffic(
    [
      {
        tick: 0,
        roots: ['cache'],
        nodes: [{ id: 'cache', tag: 'RoutingCache', sizeBytes: 50000, refs: [] }],
      },
      {
        tick: 10,
        roots: ['cache'],
        nodes: [{ id: 'cache', tag: 'RoutingCache', sizeBytes: 50000, refs: [] }],
      },
      {
        tick: 20,
        roots: ['cache'],
        nodes: [{ id: 'cache', tag: 'RoutingCache', sizeBytes: 50000, refs: [] }],
      },
    ],
    defaultConfig,
  );

  expect(report).toEqual({
    leakDetected: false,
    netHeapGrowthBytes: 0,
    heapSlopeBytesPerTick: 0,
    consecutiveGrowthTicks: 0,
    suspectTags: [],
    topRetainers: [],
  });
});

test('filters out unreachable garbage before computing leak slopes', () => {
  const report = mod.analyzeMemoryTraffic(
    [
      {
        tick: 0,
        roots: ['root'],
        nodes: [{ id: 'root', tag: 'App', sizeBytes: 100, refs: [] }],
      },
      {
        tick: 5,
        roots: ['root'],
        nodes: [
          { id: 'root', tag: 'App', sizeBytes: 100, refs: [] },
          { id: 'dead1', tag: 'TempDto', sizeBytes: 5000, refs: [] },
        ],
      },
      {
        tick: 10,
        roots: ['root'],
        nodes: [
          { id: 'root', tag: 'App', sizeBytes: 100, refs: [] },
          { id: 'dead1', tag: 'TempDto', sizeBytes: 5000, refs: ['dead2'] },
          { id: 'dead2', tag: 'TempDto', sizeBytes: 5000, refs: ['dead1'] },
        ],
      },
    ],
    defaultConfig,
  );

  expect(report.leakDetected).toBe(false);
  expect(report.netHeapGrowthBytes).toBe(0);
  expect(report.suspectTags).toEqual([]);
  expect(report.topRetainers).toEqual([]);
});

test('rejects fewer than two snapshots, non monotonic ticks, and invalid thresholds', () => {
  expect(() =>
    mod.analyzeMemoryTraffic([{ tick: 0, roots: [], nodes: [] }], defaultConfig),
  ).toThrow();
  expect(() =>
    mod.analyzeMemoryTraffic(
      [
        { tick: 10, roots: [], nodes: [] },
        { tick: 10, roots: [], nodes: [] },
      ],
      defaultConfig,
    ),
  ).toThrow();
  expect(() =>
    mod.analyzeMemoryTraffic(
      [
        { tick: 0, roots: [], nodes: [] },
        { tick: 10, roots: [], nodes: [] },
      ],
      { ...defaultConfig, minGrowthTicks: 0 },
    ),
  ).toThrow();
  expect(() =>
    mod.analyzeMemoryTraffic(
      [
        { tick: 0, roots: [], nodes: [] },
        { tick: 10, roots: [], nodes: [] },
      ],
      { ...defaultConfig, minRetainedSlopeBytesPerTick: 0 },
    ),
  ).toThrow();
});
