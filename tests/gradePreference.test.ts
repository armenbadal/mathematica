// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  GRADE_PREFERENCE_KEY,
  loadPreferredGradeId,
  savePreferredGradeId,
} from '../src/storage/gradePreference';
import { resolveGrade } from '../src/routing';

const grades = [
  { id: 'grade-4', number: 4, order: 1, title: '4-րդ դասարան', description: '' },
  { id: 'grade-5', number: 5, order: 2, title: '5-րդ դասարան', description: '' },
  { id: 'grade-6', number: 6, order: 3, title: '6-րդ դասարան', description: '' },
];

describe('grade preference persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns null when no grade has been selected yet', () => {
    expect(loadPreferredGradeId()).toBeNull();
    expect(resolveGrade(grades, undefined, loadPreferredGradeId())?.id).toBe('grade-5');
  });

  it('restores the last selected grade when the page is reopened', () => {
    savePreferredGradeId('grade-4');

    const reopenedPreference = loadPreferredGradeId();
    expect(reopenedPreference).toBe('grade-4');
    expect(resolveGrade(grades, undefined, reopenedPreference)?.id).toBe('grade-4');
    expect(window.localStorage.getItem(GRADE_PREFERENCE_KEY)).toBe('grade-4');
  });

  it('lets an explicit valid grade URL win over the saved preference', () => {
    savePreferredGradeId('grade-4');
    expect(resolveGrade(grades, '6', loadPreferredGradeId())?.id).toBe('grade-6');
  });

  it('falls back to the saved grade for an invalid grade URL', () => {
    savePreferredGradeId('grade-6');
    expect(resolveGrade(grades, '99', loadPreferredGradeId())?.id).toBe('grade-6');
  });

  it('ignores an unknown saved grade id', () => {
    savePreferredGradeId('grade-99');
    expect(resolveGrade(grades, undefined, loadPreferredGradeId())?.id).toBe('grade-5');
  });
});
