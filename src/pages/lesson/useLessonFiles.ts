import { useCallback, useEffect, useRef, useState } from 'react';
import type { ProjectFiles } from '@/content';
import { progress, useProgressRevision } from '@/entities/progress';

/**
 * Editor files of a lesson. Edits are persisted to the progress store outside React state updaters: an updater runs
 * during render when updates queue up, and writing the store there updates every `useProgress` subscriber mid-render.
 * External progress replacements (import/reset) bump `useProgressRevision`, resyncing the open editor immediately.
 */
export function useLessonFiles(codeKey: string, initial: () => ProjectFiles) {
  const [files, setFilesState] = useState(initial);
  const latest = useRef(files);
  const initialRef = useRef(initial);
  const revision = useProgressRevision();
  const syncedRevision = useRef(revision);

  const setFiles = useCallback((next: ProjectFiles) => {
    latest.current = next;
    setFilesState(next);
  }, []);

  useEffect(() => {
    initialRef.current = initial;
  });

  useEffect(() => {
    if (revision !== syncedRevision.current) {
      syncedRevision.current = revision;
      setFiles(initialRef.current());
    }
  }, [revision, setFiles]);

  const updateFile = useCallback(
    (name: string, value: string) => {
      const next = { ...latest.current, [name]: value };
      setFiles(next);
      progress.saveCode(codeKey, next);
    },
    [codeKey, setFiles],
  );

  return { files, setFiles, updateFile };
}
