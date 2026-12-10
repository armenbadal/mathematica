import {
  createEmptyProgress,
  normalizeProgressState,
  type ProgressState,
} from '../types/schema';

export const STORAGE_KEY = 'matematika5.progress.v2';

export interface StorageAdapter {
  readonly name: string;
  load(): Promise<ProgressState | null>;
  save(state: ProgressState): Promise<void>;
  clear(): Promise<void>;
  exportToJSON(): Promise<string>;
  importFromJSON(json: string): Promise<ProgressState>;
}

export class LocalStorageAdapter implements StorageAdapter {
  readonly name = 'localStorage';

  private memory: ProgressState | null = null;

  async load(): Promise<ProgressState | null> {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return this.memory;
      }
      const parsed: unknown = JSON.parse(raw);
      const normalized = normalizeProgressState(parsed);
      this.memory = normalized;
      return normalized;
    } catch {
      return this.memory;
    }
  }

  async save(state: ProgressState): Promise<void> {
    this.memory = state;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Եթե localStorage-ը հասանելի չէ, տվյալները մնում են հիշողության մեջ։
    }
  }

  async clear(): Promise<void> {
    this.memory = null;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Անտեսում ենք՝ հիմնական նպատակը հիշողության մաքրումն է։
    }
  }

  async exportToJSON(): Promise<string> {
    const state = (await this.load()) ?? createEmptyProgress();
    return JSON.stringify(state, null, 2);
  }

  async importFromJSON(json: string): Promise<ProgressState> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      throw new Error('Ֆայլը վնասված է կամ հնարավոր չէ կարդալ։');
    }

    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error('Ֆայլի բովանդակությունը առաջընթացի տվյալներ չեն պարունակում։');
    }

    const normalized = normalizeProgressState(parsed);
    await this.save(normalized);
    return normalized;
  }
}

/**
 * Պահեստի ադապտեր Tauri դեսքթոփ հավելվածի համար։
 *
 * Հետագա քայլ. իրականացնել այս դասը՝ օգտագործելով Tauri-ի fs/plugin-store
 * հնարավորությունները, այնուհետև createStorageAdapter-ում վերադարձնել այն,
 * երբ հավելվածը գործարկվում է Tauri-ի ներսում։
 */
export class TauriStorageAdapter implements StorageAdapter {
  readonly name = 'tauri';

  async load(): Promise<ProgressState | null> {
    throw new Error('TauriStorageAdapter-ը դեռ չի իրականացվել։');
  }

  async save(_state: ProgressState): Promise<void> {
    throw new Error('TauriStorageAdapter-ը դեռ չի իրականացվել։');
  }

  async clear(): Promise<void> {
    throw new Error('TauriStorageAdapter-ը դեռ չի իրականացվել։');
  }

  async exportToJSON(): Promise<string> {
    throw new Error('TauriStorageAdapter-ը դեռ չի իրականացվել։');
  }

  async importFromJSON(_json: string): Promise<ProgressState> {
    throw new Error('TauriStorageAdapter-ը դեռ չի իրականացվել։');
  }
}

export function createStorageAdapter(): StorageAdapter {
  // Tauri-ի ավելացումից հետո այստեղ կարելի է ստուգել window.__TAURI_INTERNALS__-ը։
  return new LocalStorageAdapter();
}
