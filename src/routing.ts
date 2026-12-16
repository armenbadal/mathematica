import type { GradeMeta } from './types/schema';

export const DEFAULT_GRADE_NUMBER = 5;

export type Route =
  | { view: 'hub' }
  | { view: 'grade'; gradeNumber: string }
  | { view: 'lesson'; id: string }
  | { view: 'module'; id: string };

export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#\/?/, '');
  const [segment, id] = raw.split('/');
  if (segment === 'lesson' && id) {
    return { view: 'lesson', id };
  }
  if (segment === 'module' && id) {
    return { view: 'module', id };
  }
  if (segment === 'grade' && id) {
    return { view: 'grade', gradeNumber: id };
  }
  return { view: 'hub' };
}

export function gradePath(grade: Pick<GradeMeta, 'number'>): string {
  return `#/grade/${grade.number}`;
}

export function lessonPath(lessonId: string): string {
  return `#/lesson/${lessonId}`;
}

export function resolveGrade(
  grades: GradeMeta[],
  gradeNumber?: string,
  preferredGradeId?: string | null,
): GradeMeta | undefined {
  if (gradeNumber !== undefined) {
    const match = grades.find((grade) => String(grade.number) === gradeNumber);
    if (match) {
      return match;
    }
  }
  const preferred = preferredGradeId
    ? grades.find((grade) => grade.id === preferredGradeId)
    : undefined;
  return (
    preferred ??
    grades.find((grade) => grade.number === DEFAULT_GRADE_NUMBER) ??
    grades.slice().sort((a, b) => a.order - b.order)[0]
  );
}
