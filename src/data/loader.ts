import { parseLesson, parseModule, type LessonData, type ModuleMeta } from '../types/schema';

const moduleFiles = import.meta.glob('./modules/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, unknown>;

const lessonFiles = import.meta.glob('./lessons/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, unknown>;

export interface LibraryData {
  modules: ModuleMeta[];
  lessons: LessonData[];
  lessonsByModule: Record<string, LessonData[]>;
  issues: string[];
}

function fileName(path: string): string {
  return path.split('/').pop() ?? path;
}

export function loadLibrary(): LibraryData {
  const issues: string[] = [];
  const modules: ModuleMeta[] = [];
  const moduleIds = new Set<string>();

  for (const [path, raw] of Object.entries(moduleFiles).sort(([a], [b]) => a.localeCompare(b))) {
    const source = fileName(path);
    try {
      const module = parseModule(raw, source);
      if (moduleIds.has(module.id)) {
        issues.push(`${source}: կրկնվող module id՝ ${module.id}`);
        continue;
      }
      moduleIds.add(module.id);
      modules.push(module);
    } catch (error) {
      issues.push(error instanceof Error ? error.message : `${source}: անհայտ վալիդացիայի սխալ`);
    }
  }

  const lessons: LessonData[] = [];
  const lessonIds = new Set<string>();
  const lessonsByModule: Record<string, LessonData[]> = {};
  for (const module of modules) {
    lessonsByModule[module.id] = [];
  }

  for (const [path, raw] of Object.entries(lessonFiles).sort(([a], [b]) => a.localeCompare(b))) {
    const source = fileName(path);
    try {
      const lesson = parseLesson(raw, source);
      if (lessonIds.has(lesson.id)) {
        issues.push(`${source}: կրկնվող lesson id՝ ${lesson.id}`);
        continue;
      }
      if (!moduleIds.has(lesson.moduleId)) {
        issues.push(
          `${source}: չի գտնվել «${lesson.moduleId}» moduleId-ով մոդուլ։ Նախ ստեղծիր համապատասխան module JSON։`,
        );
        continue;
      }
      lessonIds.add(lesson.id);
      lessons.push(lesson);
      lessonsByModule[lesson.moduleId]?.push(lesson);
    } catch (error) {
      issues.push(error instanceof Error ? error.message : `${source}: անհայտ վալիդացիայի սխալ`);
    }
  }

  modules.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  lessons.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

  for (const module of modules) {
    const moduleLessons = lessonsByModule[module.id] ?? [];
    moduleLessons.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
    lessonsByModule[module.id] = moduleLessons;
    if (moduleLessons.length > 0) {
      module.status = 'available';
    }
  }

  return {
    modules,
    lessons,
    lessonsByModule,
    issues,
  };
}

export function getModuleById(library: LibraryData, moduleId: string): ModuleMeta | undefined {
  return library.modules.find((module) => module.id === moduleId);
}

export function getLessonById(library: LibraryData, lessonId: string): LessonData | undefined {
  return library.lessons.find((lesson) => lesson.id === lessonId);
}

export function getModuleLessons(library: LibraryData, moduleId: string): LessonData[] {
  return library.lessonsByModule[moduleId] ?? [];
}
