import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppPalette } from '@/src/presentation/theme';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outlined' | 'subtle';
  icon?: LucideIcon;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export function AppButton({
  label, onPress, variant = 'outlined', icon: Icon, disabled = false, accessibilityLabel,
}: AppButtonProps) {
  const palette = useAppPalette();
  const primary = variant === 'primary';
  const backgroundColor = primary ? palette.accent : variant === 'subtle' ? palette.accentSurface : palette.surface;
  const foreground = primary ? palette.onAccent : palette.accent;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor, borderColor: primary || variant === 'subtle' ? backgroundColor : palette.border },
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <View style={styles.content}>
        {Icon ? <Icon size={18} color={foreground} strokeWidth={2.1} /> : null}
        <Text style={[styles.label, { color: foreground }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  label: { fontSize: 14, fontWeight: '700' },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.5 },
});
