export interface ReplacementSummary {
  hits: number;
  misses: number;
  evictions: number;
  residentTags: number[];
}

export function simulateSetReplacement(
  tags: number[],
  ways: number,
  policy: 'lru' | 'fifo',
): ReplacementSummary {
  if (!Array.isArray(tags)) {
    throw new Error('tags must be an array');
  }
  if (!Number.isSafeInteger(ways) || ways < 1) {
    throw new Error('ways must be a positive safe integer');
  }
  if (policy !== 'lru' && policy !== 'fifo') {
    throw new Error('policy must be "lru" or "fifo"');
  }

  let hits = 0;
  let misses = 0;
  let evictions = 0;
  const residentTags: number[] = [];

  for (let i = 0; i < tags.length; i++) {
    if (!(i in tags)) {
      throw new Error('tags must not be sparse');
    }
    const tag = tags[i];
    if (!Number.isSafeInteger(tag) || tag < 0) {
      throw new Error('each tag must be a non-negative safe integer');
    }

    const index = residentTags.indexOf(tag);
    if (index !== -1) {
      hits++;
      if (policy === 'lru') {
        residentTags.splice(index, 1);
        residentTags.push(tag);
      }
    } else {
      misses++;
      if (residentTags.length === ways) {
        residentTags.shift();
        evictions++;
      }
      residentTags.push(tag);
    }
  }

  return { hits, misses, evictions, residentTags };
}
