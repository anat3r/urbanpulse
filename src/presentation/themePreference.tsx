import { createContext, useContext, useState, type ReactNode } from 'react';
import { Appearance } from 'react-native';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface ThemePreferenceStorage {
  load(): Promise<ThemePreference>;
  save(value: ThemePreference): Promise<void>;
}

interface ThemePreferenceContextValue {
  preference: ThemePreference;
  setPreference(value: ThemePreference): Promise<void>;
}

const ThemePreferenceContext = createContext<ThemePreferenceContextValue | null>(null);

export function applyThemePreference(value: ThemePreference): void {
  Appearance.setColorScheme(value === 'system' ? 'auto' : value);
}

export function ThemePreferenceProvider({
  children,
  initialPreference,
  storage,
}: {
  children: ReactNode;
  initialPreference: ThemePreference;
  storage: ThemePreferenceStorage;
}) {
  const [preference, setPreferenceState] = useState(initialPreference);

  async function setPreference(value: ThemePreference): Promise<void> {
    await storage.save(value);
    applyThemePreference(value);
    setPreferenceState(value);
  }

  return (
    <ThemePreferenceContext.Provider value={{ preference, setPreference }}>
      {children}
    </ThemePreferenceContext.Provider>
  );
}

export function useThemePreference(): ThemePreferenceContextValue {
  const context = useContext(ThemePreferenceContext);
  if (!context) throw new Error('ThemePreferenceProvider is missing.');
  return context;
}
