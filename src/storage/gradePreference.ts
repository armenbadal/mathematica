export const GRADE_PREFERENCE_KEY = 'matematika5.selectedGrade.v1';

export function loadPreferredGradeId(): string | null {
  try {
    const value = window.localStorage.getItem(GRADE_PREFERENCE_KEY);
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  } catch {
    return null;
  }
}

export function savePreferredGradeId(gradeId: string): void {
  try {
    window.localStorage.setItem(GRADE_PREFERENCE_KEY, gradeId);
  } catch {
    // Եթե localStorage-ը հասանելի չէ, ընտրությունը պահպանել չի հաջողվի։
  }
}
