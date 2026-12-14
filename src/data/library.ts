import {
  parseGrade,
  parseLesson,
  parseModule,
  type GradeMeta,
  type LessonData,
  type ModuleMeta,
} from '../types/schema';

export interface RawLibraryFile {
  path: string;
  raw: unknown;
}

export interface RawLibraryFiles {
  grades: RawLibraryFile[];
  modules: RawLibraryFile[];
  lessons: RawLibraryFile[];
}

export interface LibraryData {
  grades: GradeMeta[];
  modules: ModuleMeta[];
  lessons: LessonData[];

  modulesByGrade: Record<string, ModuleMeta[]>;
  lessonsByModule: Record<string, LessonData[]>;

  issues: string[];
}

export function fileName(path: string): string {
  return path.split('/').pop() ?? path;
}

function bySourcePath(a: RawLibraryFile, b: RawLibraryFile): number {
  return a.path.localeCompare(b.path);
}

function byOrder<T extends { order: number; id: string }>(a: T, b: T): number {
  return a.order - b.order || a.id.localeCompare(b.id);
}

export function buildLibrary(files: RawLibraryFiles): LibraryData {
  const issues: string[] = [];

  const grades: GradeMeta[] = [];
  const gradeIds = new Set<string>();
  const gradeNumbers = new Set<number>();

  for (const file of [...files.grades].sort(bySourcePath)) {
    const source = fileName(file.path);
    try {
      const grade = parseGrade(file.raw, source);
      if (gradeIds.has(grade.id)) {
        issues.push(`${source}: կրկնվող grade id՝ ${grade.id}`);
        continue;
      }
      if (gradeNumbers.has(grade.number)) {
        issues.push(`${source}: կրկնվող grade համար՝ ${grade.number}`);
        continue;
      }
      gradeIds.add(grade.id);
      gradeNumbers.add(grade.number);
      grades.push(grade);
    } catch (error) {
      issues.push(error instanceof Error ? error.message : `${source}: անհայտ վալիդացիայի սխալ`);
    }
  }

  grades.sort((a, b) => a.order - b.order || a.number - b.number || a.id.localeCompare(b.id));

  const modules: ModuleMeta[] = [];
  const moduleIds = new Set<string>();

  for (const file of [...files.modules].sort(bySourcePath)) {
    const source = fileName(file.path);
    try {
      const module = parseModule(file.raw, source);
      if (moduleIds.has(module.id)) {
        issues.push(`${source}: կրկնվող module id՝ ${module.id}`);
        continue;
      }
      if (!gradeIds.has(module.gradeId)) {
        issues.push(
          `${source}: չի գտնվել «${module.gradeId}» gradeId-ով դասարան։ Նախ ստեղծիր համապատասխան grade JSON։`,
        );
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

  for (const file of [...files.lessons].sort(bySourcePath)) {
    const source = fileName(file.path);
    try {
      const lesson = parseLesson(file.raw, source);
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
    } catch (error) {
      issues.push(error instanceof Error ? error.message : `${source}: անհայտ վալիդացիայի սխալ`);
    }
  }

  modules.sort(byOrder);
  lessons.sort(byOrder);

  const modulesByGrade: Record<string, ModuleMeta[]> = {};
  for (const grade of grades) {
    modulesByGrade[grade.id] = [];
  }
  for (const module of modules) {
    modulesByGrade[module.gradeId]?.push(module);
  }
  for (const grade of grades) {
    modulesByGrade[grade.id]?.sort(byOrder);
  }

  const lessonsByModule: Record<string, LessonData[]> = {};
  for (const module of modules) {
    lessonsByModule[module.id] = [];
  }
  for (const lesson of lessons) {
    lessonsByModule[lesson.moduleId]?.push(lesson);
  }
  for (const module of modules) {
    const moduleLessons = lessonsByModule[module.id] ?? [];
    moduleLessons.sort(byOrder);
    lessonsByModule[module.id] = moduleLessons;
    if (moduleLessons.length > 0) {
      module.status = 'available';
    }
  }

  return {
    grades,
    modules,
    lessons,
    modulesByGrade,
    lessonsByModule,
    issues,
  };
}

export function getGradeById(library: LibraryData, gradeId: string): GradeMeta | undefined {
  return library.grades.find((grade) => grade.id === gradeId);
}

export function getGradeModules(library: LibraryData, gradeId: string): ModuleMeta[] {
  return library.modulesByGrade[gradeId] ?? [];
}

export function getModuleById(library: LibraryData, moduleId: string): ModuleMeta | undefined {
  return library.modules.find((module) => module.id === moduleId);
}

export function getModuleLessons(library: LibraryData, moduleId: string): LessonData[] {
  return library.lessonsByModule[moduleId] ?? [];
}

export function getLessonById(library: LibraryData, lessonId: string): LessonData | undefined {
  return library.lessons.find((lesson) => lesson.id === lessonId);
}

export function getGradeByLessonId(
  library: LibraryData,
  lessonId: string,
): GradeMeta | undefined {
  const lesson = getLessonById(library, lessonId);
  if (!lesson) {
    return undefined;
  }
  const module = getModuleById(library, lesson.moduleId);
  if (!module) {
    return undefined;
  }
  return getGradeById(library, module.gradeId);
}

export function getGradeLessons(library: LibraryData, gradeId: string): LessonData[] {
  return getGradeModules(library, gradeId).flatMap((module) =>
    getModuleLessons(library, module.id),
  );
}
