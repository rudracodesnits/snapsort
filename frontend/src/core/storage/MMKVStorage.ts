/**
 * SnapSort AI — MMKV Storage Wrapper
 * Type-safe key-value storage with serialization
 */

import { NativeModules } from 'react-native';
import { MMKV } from 'react-native-mmkv';
import { AppSettings } from '@core/types';
import { STORAGE_KEYS } from '@core/constants';

function openPreferences() {
  const key: string | null = NativeModules.LocalLibrary.preferenceKey();
  // Keep the old namespace readable for upgrades. Never open it with the new key.
  const legacy = () =>
    new MMKV({ id: 'snapsort-storage', encryptionKey: 'snapsort-secure-key-2024' });
  if (!key) return legacy();
  const current = new MMKV({ id: 'snapsort-settings-v2', encryptionKey: key });
  if (!current.contains('migrated')) {
    const previous = legacy();
    for (const name of [STORAGE_KEYS.SETTINGS, STORAGE_KEYS.SEARCH_HISTORY]) {
      const value = previous.getString(name);
      if (value !== undefined) {
        current.set(name, value);
        if (current.getString(name) === value) previous.delete(name);
      }
    }
    current.set('migrated', true);
  }
  return current;
}
const storage = openPreferences();

/**
 * Type-safe MMKV storage wrapper
 */
export const MMKVStorage = {
  /** Store a string value */
  setString: (key: string, value: string): void => {
    storage.set(key, value);
  },

  /** Retrieve a string value */
  getString: (key: string): string | undefined => {
    return storage.getString(key);
  },

  /** Store a number value */
  setNumber: (key: string, value: number): void => {
    storage.set(key, value);
  },

  /** Retrieve a number value */
  getNumber: (key: string): number | undefined => {
    return storage.getNumber(key);
  },

  /** Store a boolean value */
  setBoolean: (key: string, value: boolean): void => {
    storage.set(key, value);
  },

  /** Retrieve a boolean value */
  getBoolean: (key: string): boolean | undefined => {
    return storage.getBoolean(key);
  },

  /** Store a JSON-serializable object */
  setObject: <T>(key: string, value: T): void => {
    storage.set(key, JSON.stringify(value));
  },

  /** Retrieve and parse a JSON-serializable object */
  getObject: <T>(key: string): T | undefined => {
    const raw = storage.getString(key);
    if (!raw) return undefined;
    try {
      return JSON.parse(raw) as T;
    } catch {
      console.error(`[MMKVStorage] Failed to parse object for key: ${key}`);
      return undefined;
    }
  },

  /** Delete a key */
  delete: (key: string): void => {
    storage.delete(key);
  },

  /** Check if a key exists */
  contains: (key: string): boolean => {
    return storage.contains(key);
  },

  /** Get all stored keys */
  getAllKeys: (): string[] => {
    return storage.getAllKeys();
  },

  /** Clear all stored data */
  clearAll: (): void => {
    storage.clearAll();
  },

  /** Get the raw MMKV instance for Zustand persist middleware */
  getRawInstance: (): MMKV => storage,
};

// ─── Typed Storage Accessors ────────────────────────────────────────

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  autoScan: true,
  autoOCR: true,
  scanInterval: 3600000, // 1 hour
  maxConcurrentOCR: 2,
  imageQuality: 'medium',
  storageWarningThreshold: 80,
  hapticFeedback: true,
  notifications: true,
  onboardingComplete: false,
};

export const SettingsStorage = {
  get: (): AppSettings => {
    return MMKVStorage.getObject<AppSettings>(STORAGE_KEYS.SETTINGS) ?? DEFAULT_SETTINGS;
  },

  set: (settings: AppSettings): void => {
    MMKVStorage.setObject(STORAGE_KEYS.SETTINGS, settings);
  },

  update: (partial: Partial<AppSettings>): AppSettings => {
    const current = SettingsStorage.get();
    const updated = { ...current, ...partial };
    SettingsStorage.set(updated);
    return updated;
  },

  reset: (): void => {
    SettingsStorage.set(DEFAULT_SETTINGS);
  },
};

export const SearchHistoryStorage = {
  get: (): string[] => {
    return MMKVStorage.getObject<string[]>(STORAGE_KEYS.SEARCH_HISTORY) ?? [];
  },

  add: (query: string): void => {
    const history = SearchHistoryStorage.get();
    const filtered = history.filter((q) => q !== query);
    const updated = [query, ...filtered].slice(0, 20);
    MMKVStorage.setObject(STORAGE_KEYS.SEARCH_HISTORY, updated);
  },

  remove: (query: string): void => {
    const history = SearchHistoryStorage.get();
    const updated = history.filter((q) => q !== query);
    MMKVStorage.setObject(STORAGE_KEYS.SEARCH_HISTORY, updated);
  },

  clear: (): void => {
    MMKVStorage.delete(STORAGE_KEYS.SEARCH_HISTORY);
  },
};
