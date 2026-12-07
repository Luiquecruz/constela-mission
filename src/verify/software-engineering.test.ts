import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../content/languages';
import type { Lesson } from '../content/types';
import { nodeAdapter } from '../engines/node/adapter';
import { TEST_FILES } from '../engines/testFiles';
import { defineChallengeSuite } from './challengeSuite';
import { csharpGrader, frameworkGrader, pythonGrader } from './graders';
import { DATED, datedIn } from './noDates';
import { createTrackStandards, languageOf, testNamesOf, variantViolations, type Violation } from './trackStandards';

/**
 * Verification of the Software Engineering track: the content standards of .claude/docs/software-engineering-track.md and, through the
 * engine of each language the learner can choose, every challenge's solution passing and starter failing.
 */

const TRACK_ID = 'software-engineering';
const EXTRA_TAGS = ['core', 'performance', 'architecture', 'security', 'sre', 'capstone'];
const PRODUCTION_CLOSING = ['## What breaks in production', '## Common mistakes', '## In practice', '## Check yourself'];
/** Official hardware, runtime, OS, networking, distributed-systems, SRE, security and FinOps domains. */
const RESOURCE_HOSTS = new Set([
  'www.intel.com', 'developer.arm.com', 'www.amd.com', 'ieeexplore.ieee.org', 'standards.ieee.org', 'www.agner.org', 'www.akkadia.org',
  'lwn.net', 'www.kernel.org', 'man7.org', 'docs.kernel.org', 'v8.dev', 'docs.python.org', 'peps.python.org', 'learn.microsoft.com',
  'nodejs.org', 'developer.mozilla.org', 'www.rfc-editor.org', 'datatracker.ietf.org', 'httpwg.org', 'sre.google', 'research.google',
  'builder.aws.com', 'docs.aws.amazon.com', 'cloud.google.com', 'docs.cloud.google.com', 'martinfowler.com', 'dora.dev', 'owasp.org',
  'csrc.nist.gov', 'www.postgresql.org', 'rocksdb.org', 'raft.github.io', 'jepsen.io', 'opentelemetry.io', 'www.finops.org',
  'teamtopologies.com', 'github.com', 'dl.acm.org', 'www.usenix.org', 'arxiv.org', 'cacm.acm.org',
]);
/**
 * A bridge from another programming language or ecosystem: the track teaches software engineering fundamentals, not a translation.
 * Naming a language or runtime as part of a system (V8, CPython, CLR, Rust services) is content, not a bridge.
 */
const BRIDGE =
  /^## Coming from\b|\b(?:[Ii]f|[Ww]hen) you (?:know|come from|are used to|have used) (?:PHP|Java|Python|C#|Ruby|Go|JavaScript|TypeScript|Node)(?![\w#])|\b(?:just )?like (?:in|with) (?:PHP|Java|Python|C#|Ruby|Go|JavaScript)(?![\w#])|\bPHP\b|[Mm]agento|\bLaravel\b|\bSymfony\b/m;

const standards = createTrackStandards({
  trackId: TRACK_ID,
  resourceHosts: RESOURCE_HOSTS,
  extraTags: EXTRA_TAGS,
  bridge: BRIDGE,
  theoryWordLimits: () => [500, 1500],
});
const { track, modules, eachLesson } = standards;

/** A word that belongs to one language: a camelCase or snake_case identifier, or the verb one language uses for errors. */
const LANGUAGE_SPECIFIC_WORD = /\b[a-z][a-z0-9]*[A-Z][A-Za-z0-9]*\b|\b[a-z0-9]+_[a-z0-9_]+\b|\b(?:throws|raises)\b/;

/** Every theory closes with What breaks in production (>= 40 words), Common mistakes, In practice, and Check yourself. */
function productionSectionViolations(lesson: Lesson): Violation[] {
  const violations: Violation[] = [];
  const headings = lesson.theory.split('\n').filter((line) => line.startsWith('## '));
  if (headings.length < PRODUCTION_CLOSING.length + 1 || headings.slice(-PRODUCTION_CLOSING.length).join('|') !== PRODUCTION_CLOSING.join('|')) {
    violations.push({
      rule: 'theory-production-headings',
      detail: `at least one concept section, then ${PRODUCTION_CLOSING.join(', ')} as the last sections; got ${headings.join(', ')}`,
    });
  }
  const parts = lesson.theory.split('\n## What breaks in production\n');
  const body = parts.length < 2 ? '' : parts[1].split('\n## ')[0];
  const words = body.split(/\s+/).filter(Boolean).length;
  if (words < 40) {
    violations.push({
      rule: 'theory-production-length',
      detail: `"## What breaks in production" has ${words} words, expected at least 40`,
    });
  }
  return violations;
}

/** A learner who switches language meets the same lesson: every variant declares the same test names, in the same order. */
function sameTestsViolations(lesson: Lesson): Violation[] {
  const [first, ...others] = lesson.variants;
  if (!first) {
    return [];
  }
  const expected = testNamesOf(first).join('\n');
  return others
    .filter((challenge) => testNamesOf(challenge).join('\n') !== expected)
    .map((challenge) => ({ rule: 'same-tests', detail: `[${languageOf(challenge)}] declares different test names or order than [${languageOf(first)}]` }));
}

/** Test names describe behavior in plain words, so the same name reads naturally in every language. */
function neutralNameViolations(lesson: Lesson): Violation[] {
  return lesson.variants.flatMap((challenge) =>
    testNamesOf(challenge)
      .filter((name) => LANGUAGE_SPECIFIC_WORD.test(name))
      .map((name) => ({ rule: 'test-name-neutral', detail: `[${languageOf(challenge)}] "${name}" names "${LANGUAGE_SPECIFIC_WORD.exec(name)?.[0]}"` })),
  );
}

const challengeViolations = (lesson: Lesson): Violation[] => [
  ...lesson.variants.flatMap(variantViolations),
  ...sameTestsViolations(lesson),
  ...neutralNameViolations(lesson),
];

const violationsOf = (lesson: Lesson): Violation[] => [
  ...standards.violationsOf(lesson),
  ...productionSectionViolations(lesson),
  ...challengeViolations(lesson),
];

describe('software-engineering track', () => {
  it('offers Node.js, Python and C#, only languages with a beginner-mistake marker, and numbers modules consecutively from 01', () => {
    expect(track!.languages).toEqual(['node', 'python', 'csharp']);
    expect(track!.languages.filter((language) => !TEST_FILES[LANGUAGES[language].engine].marker)).toEqual([]);
    expect(modules.map((module) => module.number)).toEqual(modules.map((_, index) => index + 1));
    expect(modules.filter((module) => module.optional)).toEqual([]);
  });

  it('carries no dates and no language bridges in the track and module texts', () => {
    const texts = [`${track!.title}\n${track!.description}\n${track!.version}`, ...modules.map((module) => `${module.title}\n${module.description}`)];
    expect(texts.filter((text) => datedIn(text) !== undefined || BRIDGE.test(text))).toEqual([]);
  });

  it('recognises changelog wording and leaves numbers alone', () => {
    const dated = ['## Status as of 2026-05-01', 'released in 2024', 'as of 2025', 'since 2017', 'March 2026', 'see the changelog', 'the latest version adds', 'on 2026-01-15'];
    const timeless = ['86,400 seconds in a day', '64-byte cache line', 'IEEE 754 binary32', 'Ring 0 and Ring 3', '2,000 requests per second'];
    expect(dated.filter((text) => !DATED.test(text))).toEqual([]);
    expect(timeless.filter((text) => DATED.test(text))).toEqual([]);
  });

  it('recognises identifiers in test names and leaves plain words alone', () => {
    const specific = ['executeProgram runs loops', 'schedule_pipeline computes stalls', 'the constructor throws', 'raises a ValueError', 'maxCycles stops'];
    const neutral = ['loads immediate values and computes arithmetic in registers', 'runs independent instructions with zero stalls', 'stops with an error when execution exceeds the cycle limit'];
    expect(specific.filter((name) => !LANGUAGE_SPECIFIC_WORD.test(name))).toEqual([]);
    expect(neutral.filter((name) => LANGUAGE_SPECIFIC_WORD.test(name))).toEqual([]);
  });

  it('recognises language bridges and leaves systems that use a language alone', () => {
    const bridges = ['## Coming from PHP', 'If you know Java, a thread is', 'just like in Python', 'a Magento cron', 'when you come from C#'];
    const content = ['V8 hidden classes and inline caches', 'CPython reference counting', 'CLR generational heap', 'written in C++', 'Rust services'];
    expect(bridges.filter((text) => !BRIDGE.test(text))).toEqual([]);
    expect(content.filter((text) => BRIDGE.test(text))).toEqual([]);
  });

  it.each(eachLesson)('%s ships its challenge, if any, in every language of the track, each graded by its own engine', (_, lesson) => {
    const expected = lesson.hasChallenge ? track!.languages.map((language) => [language, LANGUAGES[language].engine]) : [];
    expect(lesson.variants.map((challenge) => [challenge.language, challenge.engine])).toEqual(expected);
  });

  it.each(eachLesson)('%s follows the content standards', (_, lesson) => {
    expect(violationsOf(lesson).map(({ rule, detail }) => `${rule}: ${detail}`)).toEqual([]);
  });
});

defineChallengeSuite(TRACK_ID, frameworkGrader(nodeAdapter), 'node');
defineChallengeSuite(TRACK_ID, pythonGrader(), 'python');
defineChallengeSuite(TRACK_ID, csharpGrader(), 'csharp');
