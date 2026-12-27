export type TrackFlag = boolean | 'wip';

/**
 * Visibility flag for every track in `src/content/`.
 * - `true`: published and shown to learners.
 * - `'wip'`: shown to learners with a Work in Progress indicator while stages are released gradually.
 * - `false`: hidden from the UI while keeping its content and verification suites.
 */
export const TRACK_FLAGS: Readonly<Record<string, TrackFlag>> = {
  'software-engineering': 'wip',
  typescript: true,
  react: true,
  nextjs: true,
  'react-state': true,
  architecture: true,
  angular: true,
  node: true,
  python: true,
  csharp: true,
  'java-spring': true,
  'system-design': true,
  cicd: true,
  'ai-engineering': true,
  vue: false,
};

/**
 * Whether a track is shown to learners. Both `true` and `'wip'` tracks are enabled; tracks without a flag are enabled.
 */
export function isTrackEnabled(trackId: string): boolean {
  return TRACK_FLAGS[trackId] !== false;
}

/**
 * Whether a track is currently marked as Work in Progress.
 */
export function isTrackWip(trackId: string): boolean {
  return TRACK_FLAGS[trackId] === 'wip';
}
