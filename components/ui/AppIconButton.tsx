import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { useAppPalette } from '@/src/presentation/theme';

interface AppIconButtonProps {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  filled?: boolean;
  loading?: boolean;
}

export function AppIconButton({ icon: Icon, label, onPress, disabled = false, filled = false, loading = false }: AppIconButtonProps) {
  const palette = useAppPalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: filled ? palette.accentSurface : palette.surface, borderColor: palette.border },
        pressed && !disabled && !loading && styles.pressed,
        (disabled || loading) && styles.disabled,
      ]}>
      {loading ? <ActivityIndicator color={palette.accent} /> : <Icon size={21} color={palette.accent} strokeWidth={2.1} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 12 },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.5 },
});
