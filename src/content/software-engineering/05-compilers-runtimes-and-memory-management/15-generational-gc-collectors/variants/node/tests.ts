test('reclaims short lived young allocations and promotes survivors across generations', () => {
  const gc = new mod.GenerationalGc({ edenCapacityBytes: 1024, promotionAge: 2 });
  gc.allocate('longLived', 256);
  gc.allocate('temp1', 128);
  gc.allocate('temp2', 64);
  gc.addRoot('longLived');

  const m1 = gc.minorCollect();
  expect(m1).toEqual({
    reclaimedCount: 2,
    reclaimedBytes: 192,
    promotedCount: 0,
    promotedIds: [],
    rememberedRootsScanned: 0,
  });
  expect(gc.stats().gen1Count).toBe(1);

  const m2 = gc.minorCollect();
  expect(m2).toEqual({
    reclaimedCount: 0,
    reclaimedBytes: 0,
    promotedCount: 1,
    promotedIds: ['longLived'],
    rememberedRootsScanned: 0,
  });
  expect(gc.stats().gen2Count).toBe(1);
  expect(gc.stats().totalPromotions).toBe(1);
});

// beginner mistake: ignoring old to young remembered set entries during a minor collection
test('preserves young objects referenced from tenured parents via the remembered set', () => {
  const gc = new mod.GenerationalGc({ edenCapacityBytes: 1024, promotionAge: 1 });
  gc.allocate('oldCache', 512);
  gc.addRoot('oldCache');
  expect(gc.minorCollect().promotedIds).toEqual(['oldCache']);

  // Allocate new young child referenced ONLY through Tenured oldCache (zero direct root).
  gc.allocate('freshChild', 64);
  gc.addReference('oldCache', 'freshChild');
  expect(gc.stats().rememberedSetSize).toBe(1);

  const minor = gc.minorCollect();
  expect(minor.rememberedRootsScanned).toBe(1);
  expect(minor.reclaimedCount).toBe(0);
  expect(minor.promotedIds).toEqual(['freshChild']);
  // Once freshChild promotes to Gen 2, remembered edge clears because both are Gen 2.
  expect(gc.stats().rememberedSetSize).toBe(0);
});

test('leaves unreachable tenured garbage until a major collection runs', () => {
  const gc = new mod.GenerationalGc({ edenCapacityBytes: 1024, promotionAge: 1 });
  gc.allocate('tenuredDead', 300);
  gc.allocate('tenuredLive', 200);
  gc.addRoot('tenuredDead');
  gc.addRoot('tenuredLive');
  gc.minorCollect();

  gc.removeRoot('tenuredDead');
  const minorAfterUnroot = gc.minorCollect();
  expect(minorAfterUnroot.reclaimedCount).toBe(0);
  expect(gc.stats().gen2Count).toBe(2);

  const major = gc.majorCollect();
  expect(major).toEqual({
    reclaimedCount: 1,
    reclaimedBytes: 300,
    liveCount: 1,
    liveBytes: 200,
  });
  expect(gc.stats().gen2Count).toBe(1);
});

test('rejects invalid promotion age, capacity bounds, and unknown object references', () => {
  expect(() => new mod.GenerationalGc({ edenCapacityBytes: 0, promotionAge: 2 })).toThrow();
  expect(() => new mod.GenerationalGc({ edenCapacityBytes: 512, promotionAge: 0 })).toThrow();
  expect(() => new mod.GenerationalGc({ edenCapacityBytes: 512, promotionAge: 11 })).toThrow();

  const gc = new mod.GenerationalGc({ edenCapacityBytes: 128, promotionAge: 2 });
  expect(() => gc.allocate('oversized', 256)).toThrow();
  expect(() => gc.addReference('missing', 'alsoMissing')).toThrow();
});
