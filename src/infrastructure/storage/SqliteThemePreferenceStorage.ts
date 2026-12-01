import Storage from 'expo-sqlite/kv-store';

import type { ThemePreference, ThemePreferenceStorage } from '@/src/presentation/themePreference';

const STORAGE_KEY = 'theme-preference';

export class SqliteThemePreferenceStorage implements ThemePreferenceStorage {
  async load(): Promise<ThemePreference> {
    const value = await Storage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  }

  async save(value: ThemePreference): Promise<void> {
    await Storage.setItem(STORAGE_KEY, value);
  }
}
