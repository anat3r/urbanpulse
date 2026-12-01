import { useColorScheme } from 'react-native';

export interface AppPalette {
  background: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  mutedText: string;
  border: string;
  accent: string;
  accentSurface: string;
  onAccent: string;
  danger: string;
  onDanger: string;
}

export const lightPalette: AppPalette = {
  background: '#F5F7FA',
  surface: '#FFFFFF',
  surfaceMuted: '#EDF2F7',
  text: '#1F2937',
  mutedText: '#596579',
  border: '#CFD8E3',
  accent: '#1D4ED8',
  accentSurface: '#E8F0FF',
  onAccent: '#FFFFFF',
  danger: '#B42318',
  onDanger: '#FFFFFF',
};

export const darkPalette: AppPalette = {
  background: '#101722',
  surface: '#1A2533',
  surfaceMuted: '#243247',
  text: '#F4F7FB',
  mutedText: '#B7C3D3',
  border: '#3A4B61',
  accent: '#8FB4FF',
  accentSurface: '#253A60',
  onAccent: '#101B2B',
  danger: '#FFB4AB',
  onDanger: '#41110C',
};

export function useAppPalette(): AppPalette {
  return useColorScheme() === 'dark' ? darkPalette : lightPalette;
}
