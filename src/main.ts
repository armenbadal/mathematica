import './styles/main.css';
import { getLessonById, getModuleById, loadLibrary } from './data/loader';
import { createStorageAdapter } from './storage/StorageAdapter';
import { renderHubView } from './ui/HubView';
import { renderLessonView } from './ui/LessonView';
import {
  createEmptyLessonProgress,
  createEmptyProgress,
  type LessonProgress,
  type ProgressState,
} from './types/schema';

const appRoot = document.getElementById('app');
if (!appRoot) {
  throw new Error('Չի գտնվել #app արմատային տարրը։');
}
const app: HTMLElement = appRoot;

const storage = createStorageAdapter();
const library = loadLibrary();
let progress: ProgressState = createEmptyProgress();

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

type Route = { view: 'hub' } | { view: 'lesson'; id: string } | { view: 'module'; id: string };

function parseRoute(): Route {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [segment, id] = raw.split('/');
  if (segment === 'lesson' && id) {
    return { view: 'lesson', id };
  }
  if (segment === 'module' && id) {
    return { view: 'module', id };
  }
  return { view: 'hub' };
}

function openLesson(lessonId: string): void {
  if (!getLessonById(library, lessonId)) {
    return;
  }
  const target = `#/lesson/${lessonId}`;
  if (window.location.hash === target) {
    render();
  } else {
    window.location.hash = target;
  }
}

function goToHub(): void {
  if (window.location.hash === '#/' || window.location.hash === '') {
    render();
  } else {
    window.location.hash = '#/';
  }
}

function render(): void {
  const route = parseRoute();

  if (route.view === 'module') {
    const lessons = library.lessonsByModule[route.id] ?? [];
    const firstLesson = lessons[0];
    if (firstLesson) {
      openLesson(firstLesson.id);
    } else {
      goToHub();
    }
    return;
  }

  if (route.view === 'lesson') {
    const lesson = getLessonById(library, route.id);
    const module = lesson ? getModuleById(library, lesson.moduleId) : undefined;
    if (!lesson || !module) {
      goToHub();
      return;
    }

    updateLessonProgress(lesson.id, (current) => ({
      ...current,
      lastVisited: new Date().toISOString(),
    }));

    document.title = `${lesson.title} — Մաթեմատիկա 5`;
    renderLessonView(app, {
      module,
      lesson,
      progress: getLessonProgress(lesson.id),
      onBack: goToHub,
      onProgressChange: (updater) => updateLessonProgress(lesson.id, updater),
    });
  } else {
    document.title = 'Մաթեմատիկա 5 — Ինտերակտիվ ինքնուսույց';
    renderHubView(app, {
      library,
      progress,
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
