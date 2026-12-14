import { buildLibrary, type RawLibraryFile, type RawLibraryFiles } from './library';

export * from './library';

const gradeFiles = import.meta.glob('./grades/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, unknown>;

const moduleFiles = import.meta.glob('./modules/**/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, unknown>;

const lessonFiles = import.meta.glob('./lessons/**/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, unknown>;

function toRawFiles(files: Record<string, unknown>): RawLibraryFile[] {
  return Object.entries(files).map(([path, raw]) => ({ path, raw }));
}

export function loadLibrary() {
  const files: RawLibraryFiles = {
    grades: toRawFiles(gradeFiles),
    modules: toRawFiles(moduleFiles),
    lessons: toRawFiles(lessonFiles),
  };
  return buildLibrary(files);
}
