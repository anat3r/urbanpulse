import { Heart } from 'lucide-react-native';
import { useState } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';

import { useAppPalette } from '@/src/presentation/theme';

interface FavoriteHeartButtonProps {
  active: boolean;
  pending?: boolean;
  onPress: () => void;
  stopName: string;
}

export function FavoriteHeartButton({ active, pending = false, onPress, stopName }: FavoriteHeartButtonProps) {
  const palette = useAppPalette();
  const [scale] = useState(() => new Animated.Value(1));

  function press() {
    scale.setValue(1);
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.18, duration: 120, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 160, useNativeDriver: true }),
    ]).start();
    onPress();
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${active ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}: ${stopName}`}
      accessibilityState={{ disabled: pending, selected: active }}
      disabled={pending}
      onPress={press}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: active ? palette.accentSurface : palette.surface, borderColor: palette.border },
        pressed && styles.pressed,
        pending && styles.pending,
      ]}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Heart size={22} color={active ? palette.danger : palette.accent} fill={active ? palette.danger : 'none'} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 12 },
  pressed: { opacity: 0.75 },
  pending: { opacity: 0.5 },
});
