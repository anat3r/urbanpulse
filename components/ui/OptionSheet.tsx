import { Check, X } from 'lucide-react-native';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppPalette } from '@/src/presentation/theme';

export interface SheetOption<T extends string> {
  value: T;
  label: string;
}

interface OptionSheetProps<T extends string> {
  title: string;
  visible: boolean;
  options: SheetOption<T>[];
  selected: T;
  onSelect: (value: T) => void;
  onClose: () => void;
}

export function OptionSheet<T extends string>({
  title, visible, options, selected, onSelect, onClose,
}: OptionSheetProps<T>) {
  const palette = useAppPalette();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Zamknij wybór" />
        <View style={[styles.sheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Zamknij" onPress={onClose} style={styles.close}>
              <X size={22} color={palette.text} />
            </Pressable>
          </View>
          <FlatList
            data={options}
            keyExtractor={(option) => option.value}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: selected === item.value }}
                onPress={() => { onSelect(item.value); onClose(); }}
                style={({ pressed }) => [
                  styles.option,
                  { backgroundColor: selected === item.value ? palette.accentSurface : palette.surface },
                  pressed && styles.pressed,
                ]}>
                <Text style={[styles.optionText, { color: palette.text }]}>{item.label}</Text>
                {selected === item.value ? <Check size={20} color={palette.accent} /> : null}
              </Pressable>
            )}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#0008' },
  sheet: { maxHeight: '70%', borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, padding: 16, paddingBottom: 28 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  title: { fontSize: 18, fontWeight: '700' },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  option: { minHeight: 52, paddingHorizontal: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderRadius: 10 },
  optionText: { fontSize: 16 },
  pressed: { opacity: 0.7 },
});
