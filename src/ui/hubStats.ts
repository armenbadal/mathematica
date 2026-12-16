import { getGradeLessons } from '../data/loader';
import type { LibraryData } from '../data/loader';
import {
  createEmptyLessonProgress,
  LESSON_STAR_CAP,
  type LessonData,
  type LessonProgress,
  type ProgressState,
} from '../types/schema';

export interface GradeStats {
  lessons: LessonData[];
  totalStars: number;
  maxStars: number;
  totalSolved: number;
  completedTests: number;
  attempts: number;
  correct: number;
  accuracy: number;
}

export function lessonProgress(progress: ProgressState, lessonId: string): LessonProgress {
  return progress.lessons[lessonId] ?? createEmptyLessonProgress();
}

export function computeGradeStats(
  library: LibraryData,
  gradeId: string,
  progress: ProgressState,
): GradeStats {
  const lessons = getGradeLessons(library, gradeId);
  const totalStars = lessons.reduce(
    (sum, lesson) => sum + lessonProgress(progress, lesson.id).stars,
    0,
  );
  const totalSolved = lessons.reduce(
    (sum, lesson) => sum + lessonProgress(progress, lesson.id).solved,
    0,
  );
  const totals = lessons.reduce(
    (acc, lesson) => {
      const item = lessonProgress(progress, lesson.id);
      acc.attempts += item.attempts;
      acc.correct += item.correct;
      return acc;
    },
    { attempts: 0, correct: 0 },
  );
  const completedTests = lessons.filter(
    (lesson) => lessonProgress(progress, lesson.id).bestTestScore > 0,
  ).length;

  return {
    lessons,
    totalStars,
    maxStars: lessons.length * LESSON_STAR_CAP,
    totalSolved,
    completedTests,
    attempts: totals.attempts,
    correct: totals.correct,
    accuracy:
      totals.attempts > 0 ? Math.min(100, Math.round((totals.correct / totals.attempts) * 100)) : 0,
  };
}
