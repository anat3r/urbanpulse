import { StyleSheet, Text } from 'react-native';

import { useStore } from '@/src/store/useStore';
import { useAppPalette } from '@/src/presentation/theme';

export function FavoritesCounter() {
  const palette = useAppPalette();
  const count = useStore((state) => state.favorites.length);
  return <Text style={[styles.label, { color: palette.accent }]}>Ulubione ({count})</Text>;
}

const styles = StyleSheet.create({
  label: { fontWeight: '700', fontSize: 14 },
});
