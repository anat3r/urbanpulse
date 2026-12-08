import { ArrowRight, Pencil } from 'lucide-react-native';
import { router } from 'expo-router';
import { memo, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View, type ListRenderItem } from 'react-native';

import { FavoriteHeartButton } from '@/components/FavoriteHeartButton';
import { AppButton } from '@/components/ui/AppButton';
import type { Stop } from '@/src/domain/entities/Stop';
import { useAppPalette } from '@/src/presentation/theme';
import { useStore } from '@/src/store/useStore';

const FavoriteRow = memo(function FavoriteRow({ stop, pending }: { stop: Stop; pending: boolean }) {
  const palette = useAppPalette();
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(stop.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  async function saveNote() {
    setError(null);
    try {
      await useStore.getState().updateFavoriteNote(stop.stopId, note);
      setEditing(false);
    } catch (cause) {
      setNote(stop.notes ?? '');
      setError(cause instanceof Error ? cause.message : 'Nie udało się zapisać notatki.');
    }
  }

  async function remove() {
    setError(null);
    try {
      await useStore.getState().removeFavorite(stop.stopId);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Nie udało się usunąć przystanku.');
    }
  }

  function openDepartures() {
    router.replace({ pathname: '/', params: { stopId: String(stop.stopId) } });
  }

  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <View style={styles.rowHeading}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Pokaż odjazdy: ${stop.stopName}`}
          onPress={openDepartures}
          style={({ pressed }) => [styles.stopLink, pressed && styles.pressed]}>
          <View style={styles.stopDetails}>
            <Text style={[styles.name, { color: palette.text }]}>{stop.stopName}</Text>
            <Text style={[styles.muted, { color: palette.mutedText }]}>ID {stop.stopId}</Text>
          </View>
          <ArrowRight size={20} color={palette.accent} />
        </Pressable>
        <FavoriteHeartButton active pending={pending} onPress={remove} stopName={stop.stopName} />
      </View>
      {!editing && stop.notes?.trim() ? (
        <Text style={[styles.notePreview, { color: palette.mutedText }]}>{stop.notes}</Text>
      ) : null}
      {editing ? (
        <View style={styles.editor}>
          <Text style={[styles.noteLabel, { color: palette.text }]}>Notatka</Text>
          <TextInput
            accessibilityLabel={`Notatka dla ${stop.stopName}`}
            placeholder="Wpisz notatkę"
            placeholderTextColor={palette.mutedText}
            multiline
            textAlignVertical="top"
            value={note}
            onChangeText={setNote}
            style={[styles.input, { backgroundColor: palette.background, borderColor: palette.border, color: palette.text }]}
          />
          <View style={styles.editActions}>
            <View style={styles.action}><AppButton label="Anuluj" onPress={() => { setEditing(false); setError(null); }} disabled={pending} /></View>
            <View style={styles.action}><AppButton label="Zapisz notatkę" variant="primary" onPress={saveNote} disabled={pending || note === (stop.notes ?? '')} /></View>
          </View>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => { setNote(stop.notes ?? ''); setEditing(true); }}
          style={({ pressed }) => [styles.editLink, pressed && styles.pressed]}>
          <Pencil size={16} color={palette.accent} />
          <Text style={[styles.editText, { color: palette.accent }]}>{stop.notes?.trim() ? 'Edytuj notatkę' : 'Dodaj notatkę'}</Text>
        </Pressable>
      )}
      {error ? <Text style={[styles.error, { color: palette.danger }]}>{error}</Text> : null}
    </View>
  );
});

export default function FavoritesScreen() {
  const palette = useAppPalette();
  const currentUser = useStore((state) => state.currentUser);
  const favorites = useStore((state) => state.favorites);
  const pendingFavoriteIds = useStore((state) => state.pendingFavoriteIds);
  const storeError = useStore((state) => state.error);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    useStore.getState().loadFavorites().catch(() => undefined).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [currentUser]);

  const renderFavorite = useCallback<ListRenderItem<Stop>>(
    ({ item }) => <FavoriteRow stop={item} pending={pendingFavoriteIds.includes(item.stopId)} />,
    [pendingFavoriteIds]
  );

  if (!currentUser) {
    return (
      <View style={[styles.container, { backgroundColor: palette.background }]}>
        <Text style={[styles.title, { color: palette.text }]}>Zaloguj się, aby zobaczyć ulubione przystanki.</Text>
        <AppButton label="Zaloguj się" variant="primary" onPress={() => router.replace('/auth')} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <Text style={[styles.title, { color: palette.text }]}>Zapisane przystanki ({favorites.length})</Text>
      {loading ? <ActivityIndicator accessibilityLabel="Ładowanie ulubionych" color={palette.accent} /> : null}
      {storeError ? <Text style={[styles.error, { color: palette.danger }]}>{storeError}</Text> : null}
      <FlatList
        data={favorites}
        keyExtractor={(stop) => String(stop.stopId)}
        keyboardShouldPersistTaps="handled"
        renderItem={renderFavorite}
        ListEmptyComponent={!loading ? <Text style={[styles.empty, { color: palette.mutedText }]}>Nie masz jeszcze ulubionych przystanków.</Text> : undefined}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 16 },
  listContent: { flexGrow: 1, paddingBottom: 24 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 10 },
  rowHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stopLink: { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8 },
  stopDetails: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700' },
  muted: { fontSize: 12, marginTop: 4 },
  notePreview: { fontSize: 13, marginTop: 8 },
  editLink: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', marginTop: 4 },
  editText: { fontSize: 14, fontWeight: '700' },
  editor: { marginTop: 12 },
  noteLabel: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  input: { minHeight: 80, borderWidth: 1, borderRadius: 10, padding: 10, fontSize: 15 },
  editActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  action: { flex: 1 },
  error: { fontSize: 14, marginVertical: 8 },
  empty: { textAlign: 'center', marginTop: 32, fontSize: 14 },
  pressed: { opacity: 0.7 },
});
