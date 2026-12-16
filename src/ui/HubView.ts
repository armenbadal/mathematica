import type { LibraryData } from '../data/loader';
import { getGradeModules, getModuleLessons } from '../data/loader';
import {
  LESSON_STAR_CAP,
  type GradeMeta,
  type LessonData,
  type ModuleMeta,
  type ProgressState,
} from '../types/schema';
import { el, starIcon, svgIcon, type IconName } from './dom';
import { computeGradeStats, lessonProgress } from './hubStats';
import mathosMain from '../assets/mathos/mathos-main.png';
import thathosMain from '../assets/thathos/thathos-main.png';

export interface HubViewOptions {
  library: LibraryData;
  progress: ProgressState;
  grade: GradeMeta;
  grades: GradeMeta[];
  onSelectGrade: (gradeId: string) => void;
  onOpenLesson: (lessonId: string) => void;
}

interface OrderedLesson {
  lesson: LessonData;
  module: ModuleMeta;
  indexInModule: number;
}

function formatDate(iso: string | null): string {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  try {
    return new Intl.DateTimeFormat('hy-AM', { day: 'numeric', month: 'long' }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

function orderedLessons(library: LibraryData, gradeId: string): OrderedLesson[] {
  const result: OrderedLesson[] = [];
  for (const module of getGradeModules(library, gradeId)) {
    getModuleLessons(library, module.id).forEach((lesson, indexInModule) => {
      result.push({ lesson, module, indexInModule });
    });
  }
  return result;
}

function createHeroGradeChoices(
  grades: GradeMeta[],
  selectedGradeId: string,
  onSelectGrade: (gradeId: string) => void,
): HTMLElement {
  const choices = el('div', 'hero-grade-choices');
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', 'Դասարանի ընտրություն');

  for (const grade of grades) {
    const button = el('button', 'hero-grade-button', String(grade.number));
    button.type = 'button';
    button.setAttribute('aria-label', `Ընտրել ${grade.title}`);
    const isSelected = grade.id === selectedGradeId;
    button.classList.toggle('is-active', isSelected);
    button.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    button.addEventListener('click', () => onSelectGrade(grade.id));
    choices.append(button);
  }

  return choices;
}

function createStatCard(
  icon: IconName,
  label: string,
  value: string,
  note: string,
  variant: string,
): HTMLElement {
  const card = el('article', `stat-card ${variant}`);
  const top = el('div', 'stat-top');
  const iconWrap = el('span', 'stat-icon');
  iconWrap.append(svgIcon(icon, 'icon'));
  top.append(iconWrap, el('span', 'stat-label', label));
  card.append(top, el('strong', 'stat-value', value), el('span', 'stat-note', note));
  return card;
}

function createModuleCard(
  module: ModuleMeta,
  lessons: LessonData[],
  progress: ProgressState,
  onShowLessons: (lessonId: string) => void,
): HTMLElement {
  const hasLessons = lessons.length > 0;
  const moduleStars = lessons.reduce(
    (sum, lesson) => sum + lessonProgress(progress, lesson.id).stars,
    0,
  );
  const moduleSolved = lessons.reduce(
    (sum, lesson) => sum + lessonProgress(progress, lesson.id).solved,
    0,
  );
  const maxStars = lessons.length * LESSON_STAR_CAP;

  const card = el('article', `module-card ${hasLessons ? 'is-available' : 'is-coming'}`);
  card.style.setProperty('--module-accent', module.accent);
  card.style.setProperty('--module-accent-soft', module.accentSoft);

  const top = el('div', 'module-card-top');
  const order = el('span', 'module-order', String(module.order).padStart(2, '0'));
  const statePill = el('span', `module-state ${hasLessons ? 'is-open' : 'is-soon'}`);
  if (hasLessons) {
    statePill.append(starIcon('state-icon'), el('span', undefined, 'Հասանելի է'));
  } else {
    statePill.append(svgIcon('lock', 'state-icon'), el('span', undefined, 'Պատրաստվում է'));
  }
  top.append(order, statePill);

  const title = el('h3', 'module-title', module.shortTitle);
  const description = el('p', 'module-description', module.description);

  const progressWrap = el('div', 'module-progress');
  if (hasLessons) {
    const metaRow = el('div', 'module-progress-meta');
    const stars = el('span', 'module-stars');
    stars.append(starIcon('inline-star'));
    stars.append(
      el('strong', undefined, String(moduleStars)),
      document.createTextNode(` / ${maxStars} աստղ`),
    );
    metaRow.append(
      stars,
      el(
        'span',
        'module-solved',
        moduleSolved > 0 ? `Լուծված՝ ${moduleSolved}` : `${lessons.length} դաս`,
      ),
    );
    const track = el('div', 'progress-track');
    const fill = el('span', 'progress-fill');
    fill.style.width = `${maxStars > 0 ? Math.min(100, (moduleStars / maxStars) * 100) : 0}%`;
    track.append(fill);
    progressWrap.append(metaRow, track);
  } else {
    progressWrap.append(
      el(
        'p',
        'module-soon-text',
        module.status === 'available'
          ? 'Այս թեմայի դասերը շուտով կհայտնվեն։'
          : 'Այս թեման շուտով կհասանելի կլինի ինքնուրույն ուսուցման համար։',
      ),
    );
  }

  const footer = el('div', 'module-card-footer');
  footer.append(
    el(
      'span',
      'module-last-visit',
      hasLessons ? `Ընդհանուր՝ ${lessons.length} դաս` : 'Դասերը շուտով կհայտնվեն',
    ),
  );
  if (hasLessons) {
    const showButton = el('button', 'btn btn-module');
    showButton.type = 'button';
    showButton.append(el('span', undefined, 'Տես դասերը'), svgIcon('arrow', 'button-icon'));
    const firstLesson = lessons[0];
    if (firstLesson) {
      showButton.addEventListener('click', () => onShowLessons(firstLesson.id));
    }
    footer.append(showButton);
  } else {
    const soon = el('button', 'btn btn-disabled');
    soon.type = 'button';
    soon.disabled = true;
    soon.append(svgIcon('lock', 'button-icon'), el('span', undefined, 'Շուտով'));
    footer.append(soon);
  }

  card.append(top, title, description, progressWrap, footer);
  return card;
}

function createLessonCard(
  entry: OrderedLesson,
  progress: ProgressState,
  onOpen: (lessonId: string) => void,
): HTMLElement {
  const { lesson, module, indexInModule } = entry;
  const stat = lessonProgress(progress, lesson.id);
  const card = el('article', 'lesson-card');
  card.id = `lesson-card-${lesson.id}`;
  card.style.setProperty('--module-accent', module.accent);
  card.style.setProperty('--module-accent-soft', module.accentSoft);

  const top = el('div', 'lesson-card-top');
  top.append(
    el('span', 'lesson-module-badge', module.shortTitle),
    el('span', 'lesson-card-index', `Դաս ${indexInModule + 1}`),
  );

  const title = el('h3', 'lesson-title', lesson.title);
  const description = el('p', 'lesson-description', lesson.description);

  const meta = el('div', 'lesson-meta');
  const stars = el('span', 'lesson-stars');
  stars.append(starIcon('inline-star'));
  stars.append(
    el('strong', undefined, String(stat.stars)),
    document.createTextNode(` / ${LESSON_STAR_CAP} աստղ`),
  );
  meta.append(stars);
  if (lesson.estimatedMinutes) {
    meta.append(el('span', 'lesson-duration', `≈ ${lesson.estimatedMinutes} րոպե`));
  }
  meta.append(
    el(
      'span',
      'lesson-test',
      stat.bestTestScore > 0 ? `Թեստ՝ ${stat.bestTestScore}%` : 'Թեստը դեռ չի անցել',
    ),
  );
  if (stat.lastVisited) {
    meta.append(
      el('span', 'lesson-last-visit', `Վերջին այցելություն՝ ${formatDate(stat.lastVisited)}`),
    );
  }

  const track = el('div', 'progress-track');
  const fill = el('span', 'progress-fill');
  fill.style.width = `${Math.min(100, (stat.stars / LESSON_STAR_CAP) * 100)}%`;
  track.append(fill);

  const footer = el('div', 'lesson-card-footer');
  footer.append(
    el(
      'span',
      'lesson-card-note',
      stat.solved > 0 ? `Լուծված՝ ${stat.solved}` : 'Սկսելու լավ պահ է',
    ),
  );
  const action = el('button', 'btn btn-module');
  action.type = 'button';
  action.append(
    el('span', undefined, stat.solved > 0 ? 'Շարունակել' : 'Սկսել'),
    svgIcon('arrow', 'button-icon'),
  );
  action.addEventListener('click', () => onOpen(lesson.id));
  footer.append(action);

  card.append(top, title, description, meta, track, footer);
  return card;
}

function createLessonsSection(
  library: LibraryData,
  progress: ProgressState,
  gradeId: string,
  onOpen: (lessonId: string) => void,
): HTMLElement {
  const entries = orderedLessons(library, gradeId);
  const section = el('section', 'lessons-section');
  section.id = 'lessons-section';
  const head = el('div', 'section-head');
  head.append(el('h2', 'section-title', 'Դասեր'));
  section.append(head);

  if (entries.length === 0) {
    section.append(
      el('p', 'lessons-empty', 'Այս դասարանի դասերը շուտով կհայտնվեն։'),
    );
    return section;
  }

  const grid = el('div', 'lessons-grid');
  for (const entry of entries) {
    grid.append(createLessonCard(entry, progress, onOpen));
  }
  section.append(grid);
  return section;
}

export function renderHubView(root: HTMLElement, options: HubViewOptions): void {
  const { library, progress, grade, grades } = options;
  const gradeStats = computeGradeStats(library, grade.id, progress);
  const lessons = gradeStats.lessons;
  const page = el('main', 'hub');

  const hero = el('section', 'hero');
  const heroCopy = el('div', 'hero-copy');
  heroCopy.append(el('span', 'eyebrow', grade.title));
  const heading = el('h1', 'hero-title', 'Մաթեմատիկա');
  const gradeChoices = createHeroGradeChoices(grades, grade.id, options.onSelectGrade);
  heroCopy.append(heading, gradeChoices);
  heroCopy.append(
    el(
      'p',
      'hero-lead',
      'Ինտերակտիվ ինքնուսույց՝ հստակ տեսությամբ, տեսողական փորձերով, անսահման վարժություններով և ինքնաստուգմամբ։ Սովորիր քո տեմպով և վայելիր մաթեմատիկան։',
    ),
  );
  const heroVisual = el('div', 'hero-visual');
  const board = el('div', 'hero-board');
  board.append(el('div', 'hero-equation', '14 + 9 = 23'));
  const boardBar = el('div', 'hero-board-bar');
  boardBar.append(
    el('span', 'hero-board-part hero-board-part-a'),
    el('span', 'hero-board-part hero-board-part-b'),
  );
  board.append(boardBar);
  const legend = el('div', 'hero-board-legend');
  legend.append(el('span', 'hero-legend-a', 'Մաս 1'), el('span', 'hero-legend-b', 'Մաս 2'));
  board.append(legend, el('span', 'hero-board-caption', 'Մաս + Մաս = Ամբողջ'));
  heroVisual.append(board);
  hero.append(heroCopy, heroVisual);

  const companions = el('section', 'hero-companions');

  const mathosCompanion = el('article', 'companion companion-mathos');
  const mathosBubble = el('div', 'companion-bubble', 'Ողջո՜ւյն, ես Մաթոսն եմ։ Շա՜տ եմ սիրում եմ մաթեմատիկա։ Արի՛ միասին մտածենք, փորձենք ու լուծենք հետաքրքիր խնդիրներ։ Պատրա՞ստ ես։');
  const mathos = document.createElement('img');
  mathos.className = 'companion-image';
  mathos.src = mathosMain;
  mathos.alt = 'Մաթոս';
  mathos.loading = 'eager';
  mathosCompanion.append(mathosBubble, mathos);

  const thathosCompanion = el('article', 'companion companion-thathos');
  const thathosBubble = el('div', 'companion-bubble', 'Հե՜յ, ես Թաթոսն եմ։ Ես էլ եմ շատ սիրում մաթեմատիկա։ Երբեմն շտապում եմ, երբեմն էլ սխալվում, բայց երբեք չեմ ձանձրանում։ Արի՛ տեսնենք՝ ինչ հետաքրքիր բաներ կբացահայտենք միասին։');
  const thathos = document.createElement('img');
  thathos.className = 'companion-image';
  thathos.src = thathosMain;
  thathos.alt = 'Թաթոս';
  thathos.loading = 'eager';
  thathosCompanion.append(thathos, thathosBubble);

  companions.append(mathosCompanion, thathosCompanion);

  const stats = el('section', 'stats-grid');
  stats.append(
    createStatCard(
      'star',
      'Ընդհանուր աստղեր',
      String(gradeStats.totalStars),
      `Առավելագույնը՝ ${gradeStats.maxStars}`,
      'stat-stars',
    ),
    createStatCard(
      'check',
      'Լուծված վարժություններ',
      String(gradeStats.totalSolved),
      gradeStats.totalSolved === 0 ? 'Առաջին քայլը քոնն է' : 'Շարունակիր նույն ոգով',
      'stat-solved',
    ),
    createStatCard(
      'test',
      'Անցած թեստեր',
      `${gradeStats.completedTests} / ${lessons.length}`,
      'Լավագույն արդյունքները պահվում են',
      'stat-tests',
    ),
    createStatCard(
      'generator',
      'Ճիշտ պատասխաններ',
      `${gradeStats.accuracy}%`,
      gradeStats.attempts > 0
        ? `${gradeStats.correct} ճիշտ՝ ${gradeStats.attempts} փորձից`
        : 'Դեռ տվյալ չկա',
      'stat-accuracy',
    ),
  );

  const lessonsSection = createLessonsSection(library, progress, grade.id, options.onOpenLesson);
  const showModuleLessons = (lessonId: string): void => {
    const target = document.getElementById(`lesson-card-${lessonId}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      lessonsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const modulesSection = el('section', 'modules-section');
  const modulesHead = el('div', 'section-head');
  modulesHead.append(el('h2', 'section-title', 'Թեմաներ'));
  const gradeModules = getGradeModules(library, grade.id);
  const grid = el('div', 'modules-grid');
  for (const module of gradeModules) {
    grid.append(
      createModuleCard(
        module,
        getModuleLessons(library, module.id),
        progress,
        showModuleLessons,
      ),
    );
  }
  modulesSection.append(modulesHead);
  if (gradeModules.length > 0) {
    modulesSection.append(grid);
  } else {
    modulesSection.append(
      el('p', 'modules-empty', 'Այս դասարանի թեմաները շուտով կհայտնվեն։'),
    );
  }

  const footer = el('footer', 'site-footer');
  const authorLine = el('p');
  const authorLink = el('a', 'site-footer-link', 'Արմեն Բադալյան, 2026');
  authorLink.href = 'https://www.linkedin.com/in/armen-badalian/';
  authorLink.target = '_blank';
  authorLink.rel = 'noopener noreferrer';
  authorLine.append(authorLink);
  footer.append(authorLine);

  page.append(hero, companions, stats, modulesSection, lessonsSection, footer);
  root.replaceChildren(page);
}
