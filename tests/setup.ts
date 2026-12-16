/**
 * Node 22+ exposes an experimental `localStorage` getter on the global object
 * that returns `undefined` unless `--localstorage-file` is provided. That
 * getter shadows the Storage implementation supplied by the jsdom test
 * environment, so `window.localStorage` ends up `undefined` and the storage
 * tests fail with "Cannot read properties of undefined (reading 'clear')".
 *
 * This setup file installs a small in-memory Storage whenever a working one is
 * not already available, so the storage-dependent tests run reliably on any
 * Node version. It is a no-op when a functional `localStorage` already exists.
 */

interface MemoryStorage {
  readonly length: number;
  clear(): void;
  getItem(key: string): string | null;
  key(index: number): string | null;
  removeItem(key: string): void;
  setItem(key: string, value: string): void;
}

function createMemoryStorage(): MemoryStorage {
  const store = new Map<string, string>();

  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

function hasWorkingLocalStorage(): boolean {
  try {
    const storage = (globalThis as { localStorage?: unknown }).localStorage;
    return (
      !!storage &&
      typeof (storage as MemoryStorage).getItem === 'function' &&
      typeof (storage as MemoryStorage).setItem === 'function'
    );
  } catch {
    return false;
  }
}

if (!hasWorkingLocalStorage()) {
  Object.defineProperty(globalThis, 'localStorage', {
    value: createMemoryStorage(),
    writable: true,
    configurable: true,
    enumerable: false,
  });
}