import { MapPin, Send } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { getContainer } from '@/src/di/container';
import { INCIDENT_TYPES, type IncidentType } from '@/src/domain/entities/Incident';
import { INCIDENT_DESCRIPTION_LIMIT } from '@/src/use-cases/PrepareIncidentUseCase';
import { INCIDENT_LABELS } from '@/src/presentation/incidents';
import { useAppPalette } from '@/src/presentation/theme';
import { useIncidentStore } from '@/src/store/useIncidentStore';
import { useStore } from '@/src/store/useStore';

const services = getContainer();

export default function ReportScreen() {
  const palette = useAppPalette();
  const user = useStore((state) => state.currentUser);
  const { kind, id, label } = useLocalSearchParams<{ kind?: string; id?: string; label?: string }>();
  const targetId = Number(id);
  const validTarget = (kind === 'stop' || kind === 'vehicle') && Number.isSafeInteger(targetId) && targetId > 0;
  const [type, setType] = useState<IncidentType>('BREAKDOWN');
  const [description, setDescription] = useState('');
  const [phase, setPhase] = useState<'location' | 'saving' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);

  async function submit() {
    if (!user || !validTarget || (kind !== 'stop' && kind !== 'vehicle') || submitting.current) return;
    submitting.current = true;
    setError(null);
    setPhase('location');
    try {
      await services.syncStops.execute();
      const incident = await services.prepareIncident.execute({
        authorId: user.id, target: { kind, id: targetId }, type, description,
      });
      if (useStore.getState().currentUser?.id !== user.id) return;
      setPhase('saving');
      await useIncidentStore.getState().add(incident);
      router.replace({ pathname: '/updates', params: { section: 'reports' } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Nie udało się zapisać zgłoszenia.');
    } finally {
      submitting.current = false;
      setPhase(null);
    }
  }

  return (
    <ScrollView contentContainerStyle={[styles.page, { backgroundColor: palette.background }]} keyboardShouldPersistTaps="handled">
      <View style={[styles.target, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <MapPin size={22} color={palette.accent} />
        <View style={styles.targetText}>
          <Text style={{ color: palette.mutedText }}>{kind === 'vehicle' ? 'Pojazd' : 'Przystanek'}</Text>
          <Text style={[styles.title, { color: palette.text }]}>{label || (validTarget ? String(targetId) : 'Brak celu')}</Text>
        </View>
      </View>
      <Text style={[styles.info, { color: palette.mutedText }]}>
        Podejdź na odległość do 150 m. Zgłoszenie jest zapisywane na tym urządzeniu i dostępne bez sieci.
      </Text>
      {!validTarget ? <Text style={{ color: palette.danger }}>Wybierz przystanek lub pojazd na mapie.</Text> : !user ? (
        <AppButton label="Zaloguj się, aby zgłosić" variant="primary" onPress={() => router.push('/auth')} />
      ) : (
        <>
          <Text style={[styles.label, { color: palette.text }]}>Rodzaj zdarzenia</Text>
          <View style={styles.categories}>
            {INCIDENT_TYPES.map((value) => (
              <AppButton key={value} label={INCIDENT_LABELS[value]}
                variant={type === value ? 'primary' : 'outlined'}
                accessibilityLabel={type === value ? INCIDENT_LABELS[value] + ', wybrany' : INCIDENT_LABELS[value]}
                disabled={phase !== null} onPress={() => setType(value)} />
            ))}
          </View>
          <Text style={[styles.label, { color: palette.text }]}>Co się wydarzyło?</Text>
          <TextInput
            accessibilityLabel="Opis zdarzenia"
            editable={phase === null}
            multiline
            maxLength={INCIDENT_DESCRIPTION_LIMIT}
            value={description}
            onChangeText={setDescription}
            placeholder="Krótko opisz sytuację"
            placeholderTextColor={palette.mutedText}
            style={[styles.input, { color: palette.text, backgroundColor: palette.surface, borderColor: palette.border }]}
          />
          {error ? <Text accessibilityRole="alert" style={{ color: palette.danger }}>{error}</Text> : null}
          <AppButton
            label={phase === 'location' ? 'Sprawdzanie położenia…' : phase === 'saving' ? 'Zapisywanie…' : 'Zapisz zgłoszenie'}
            icon={Send}
            variant="primary"
            disabled={phase !== null || !description.trim()}
            onPress={() => void submit()}
          />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, padding: 20, gap: 16 },
  target: { alignItems: 'center', flexDirection: 'row', gap: 12, borderWidth: 1, borderRadius: 16, padding: 16 },
  targetText: { flex: 1, gap: 4 },
  title: { fontSize: 22, fontWeight: '700' },
  info: { fontSize: 14, lineHeight: 20 },
  label: { fontSize: 15, fontWeight: '700' },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { borderWidth: 1, borderRadius: 12, padding: 14, minHeight: 112, textAlignVertical: 'top', fontSize: 16 },
});
