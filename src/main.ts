import './styles/main.css';
import {
  getGradeById,
  getModuleById,
  getModuleLessons,
  getLessonById,
  loadLibrary,
  type LibraryData,
} from './data/loader';
import { createStorageAdapter } from './storage/StorageAdapter';
import { loadPreferredGradeId, savePreferredGradeId } from './storage/gradePreference';
import { renderHubView } from './ui/HubView';
import { renderLessonView } from './ui/LessonView';
import {
  createEmptyLessonProgress,
  createEmptyProgress,
  type GradeMeta,
  type LessonProgress,
  type ProgressState,
} from './types/schema';
import { gradePath, lessonPath, parseRoute, resolveGrade, type Route } from './routing';

const appRoot = document.getElementById('app');
if (!appRoot) {
  throw new Error('Չի գտնվել #app արմատային տարրը։');
}
const app: HTMLElement = appRoot;

const storage = createStorageAdapter();
const library: LibraryData = loadLibrary();
let progress: ProgressState = createEmptyProgress();
let preferredGradeId: string | null = loadPreferredGradeId();

function getLessonProgress(lessonId: string): LessonProgress {
  return progress.lessons[lessonId] ?? createEmptyLessonProgress();
}

function updateLessonProgress(
  lessonId: string,
  updater: (current: LessonProgress) => LessonProgress,
): void {
  progress = {
    ...progress,
    lessons: {
      ...progress.lessons,
      [lessonId]: updater(getLessonProgress(lessonId)),
    },
    updatedAt: new Date().toISOString(),
  };
  void storage.save(progress);
}

function rememberGrade(grade: GradeMeta): void {
  preferredGradeId = grade.id;
  savePreferredGradeId(grade.id);
}

function defaultGrade(): GradeMeta {
  const grade = resolveGrade(library.grades, undefined, preferredGradeId);
  if (!grade) {
    throw new Error('Չեն գտնվել դասարաններ։');
  }
  return grade;
}

function gradeForRoute(route: Route): GradeMeta {
  return route.view === 'grade'
    ? (resolveGrade(library.grades, route.gradeNumber, preferredGradeId) ?? defaultGrade())
    : defaultGrade();
}

function syncHash(target: string): void {
  if (window.location.hash !== target) {
    window.history.replaceState(null, '', target);
  }
}

function openLesson(lessonId: string): void {
  if (!getLessonById(library, lessonId)) {
    return;
  }
  const target = lessonPath(lessonId);
  if (window.location.hash === target) {
    render();
  } else {
    window.location.hash = target;
  }
}

function goToGrade(gradeId: string): void {
  const grade = getGradeById(library, gradeId);
  if (!grade) {
    return;
  }
  const target = gradePath(grade);
  if (window.location.hash === target) {
    render();
  } else {
    window.location.hash = target;
  }
}

function render(): void {
  const route = parseRoute(window.location.hash);

  if (route.view === 'module') {
    const module = getModuleById(library, route.id);
    if (module) {
      const firstLesson = getModuleLessons(library, module.id)[0];
      if (firstLesson) {
        openLesson(firstLesson.id);
      } else {
        goToGrade(module.gradeId);
      }
    } else {
      goToGrade(defaultGrade().id);
    }
    return;
  }

  if (route.view === 'lesson') {
    const lesson = getLessonById(library, route.id);
    const module = lesson ? getModuleById(library, lesson.moduleId) : undefined;
    const grade = module ? getGradeById(library, module.gradeId) : undefined;
    if (!lesson || !module || !grade) {
      goToGrade(defaultGrade().id);
      return;
    }

    rememberGrade(grade);
    updateLessonProgress(lesson.id, (current) => ({
      ...current,
      lastVisited: new Date().toISOString(),
    }));

    document.title = `${lesson.title} — ${grade.title}`;
    renderLessonView(app, {
      module,
      lesson,
      gradeTitle: grade.title,
      progress: getLessonProgress(lesson.id),
      onBack: () => goToGrade(grade.id),
      onProgressChange: (updater) => updateLessonProgress(lesson.id, updater),
    });
  } else {
    const grade = gradeForRoute(route);
    rememberGrade(grade);
    syncHash(gradePath(grade));
    document.title = `${grade.title} — Mathematica`;
    renderHubView(app, {
      library,
      progress,
      grade,
      grades: library.grades,
      onSelectGrade: goToGrade,
      onOpenLesson: openLesson,
    });
  }

  window.scrollTo({ top: 0, behavior: 'auto' });
}

async function boot(): Promise<void> {
  try {
    const loaded = await storage.load();
    if (loaded) {
      progress = loaded;
    } else {
      progress = createEmptyProgress();
      void storage.save(progress);
    }
    window.addEventListener('hashchange', render);
    render();

    if (library.issues.length > 0) {
      console.warn('JSON վալիդացիայի նախազգուշացումներ՝', library.issues);
    }
  } catch (error) {
    console.error(error);
    app.replaceChildren();
    const box = document.createElement('div');
    box.className = 'boot-error';
    box.textContent = 'Ցավոք, հավելվածը չկարողացավ բեռնվել։ Խնդրում ենք թարմացնել էջը։';
    app.append(box);
  }
}

void boot();
