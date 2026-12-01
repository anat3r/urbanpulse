import { Bell, ClipboardList, RefreshCw } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { AppIconButton } from '@/components/ui/AppIconButton';
import { getContainer } from '@/src/di/container';
import type { Incident } from '@/src/domain/entities/Incident';
import { isActiveNotice, type TransitNotice } from '@/src/domain/entities/TransitNotice';
import type { TransitSnapshot } from '@/src/domain/repositories/ITransitData';
import { formatSnapshotTime, INCIDENT_LABELS } from '@/src/presentation/incidents';
import { useAppPalette } from '@/src/presentation/theme';
import { useIncidentStore } from '@/src/store/useIncidentStore';
import { useStore } from '@/src/store/useStore';

const { monitorTransit } = getContainer();
const EMPTY_REPORTS: readonly Incident[] = [];

const NoticeCard = memo(function NoticeCard({ notice }: { notice: TransitNotice }) {
  const palette = useAppPalette();
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      {notice.lines.length > 0 ? <Text style={{ color: palette.accent }}>Linie {notice.lines.join(', ')}</Text> : null}
      <Text style={[styles.cardTitle, { color: palette.text }]}>{notice.title}</Text>
      {notice.description ? <Text style={[styles.body, { color: palette.mutedText }]}>{notice.description}</Text> : null}
      {notice.endsAt !== null ? <Text style={{ color: palette.mutedText }}>Do {formatSnapshotTime(notice.endsAt)}</Text> : null}
    </View>
  );
});

const ReportCard = memo(function ReportCard({ incident }: { incident: Incident }) {
  const palette = useAppPalette();
  const pending = useIncidentStore((state) => state.pendingIds.includes(incident.id));
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <Text style={{ color: palette.accent }}>{INCIDENT_LABELS[incident.type]} · {pending ? 'Zapisywanie…' : formatSnapshotTime(incident.createdAt)}</Text>
      <Text style={[styles.cardTitle, { color: palette.text }]}>{incident.targetLabel}</Text>
      <Text style={[styles.body, { color: palette.mutedText }]}>{incident.description}</Text>
    </View>
  );
});

export default function UpdatesScreen() {
  const palette = useAppPalette();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const reportsSelected = section === 'reports';
  const user = useStore((state) => state.currentUser);
  const reports = useIncidentStore((state) => user ? state.byUser[user.id] ?? EMPTY_REPORTS : EMPTY_REPORTS);
  const [snapshot, setSnapshot] = useState<TransitSnapshot<TransitNotice> | null>(null);
  const [requestNumber, setRequestNumber] = useState(0);
  const [pending, setPending] = useState(true);
  const [offline, setOffline] = useState(false);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (reportsSelected) return;
    let active = true;
    async function refresh() {
      const cached = await monitorTransit.readNotices().catch(() => null);
      if (!active) return;
      if (cached) setSnapshot(cached);
      try {
        const updated = await monitorTransit.refreshNotices();
        if (active) {
          setSnapshot(updated);
          setOffline(false);
        }
      } catch {
        if (active) setOffline(true);
      } finally {
        if (active) setPending(false);
      }
    }
    void refresh();
    return () => { active = false; };
  }, [reportsSelected, requestNumber]);

  useEffect(() => {
    if (!reportsSelected || !user) return;
    let active = true;
    useIncidentStore.getState().load(user.id).catch(() => {
      if (active) setReportsError('Nie udało się odczytać zgłoszeń.');
    });
    return () => { active = false; };
  }, [reportsSelected, user]);

  const notices = snapshot?.items.filter((notice) => isActiveNotice(notice, now)) ?? [];

  return (
    <View style={[styles.page, { backgroundColor: palette.background }]}>
      <View style={styles.heading}>
        <View style={styles.headingText}>
          <Text style={[styles.title, { color: palette.text }]}>Utrudnienia</Text>
          <Text style={{ color: palette.mutedText }}>Komunikaty ZTM Gdańsk i zgłoszenia lokalne</Text>
        </View>
        {!reportsSelected ? <AppIconButton icon={RefreshCw} label="Odśwież komunikaty" loading={pending}
          onPress={() => { setPending(true); setRequestNumber((number) => number + 1); }} /> : null}
      </View>
      <View style={styles.tabs}>
        <View style={styles.tab}>
          <AppButton label="Komunikaty" icon={Bell} variant={reportsSelected ? 'outlined' : 'primary'}
            onPress={() => router.setParams({ section: 'notices' })} />
        </View>
        <View style={styles.tab}>
          <AppButton label="Moje zgłoszenia" icon={ClipboardList} variant={reportsSelected ? 'primary' : 'outlined'}
            onPress={() => { setReportsError(null); router.setParams({ section: 'reports' }); }} />
        </View>
      </View>
      {reportsSelected ? (
        !user ? <AppButton label="Zaloguj się, aby zobaczyć zgłoszenia" onPress={() => router.push('/auth')} /> : (
          <FlatList
            data={reports}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <ReportCard incident={item} />}
            ItemSeparatorComponent={Separator}
            ListEmptyComponent={<Text style={{ color: reportsError ? palette.danger : palette.mutedText }}>
              {reportsError ?? 'Brak zgłoszeń. Aby dodać zgłoszenie, wybierz przystanek lub pojazd na mapie.'}
            </Text>}
          />
        )
      ) : (
        <>
          {snapshot ? <Text accessibilityLiveRegion="polite" style={{ color: palette.mutedText }}>
            {offline ? 'Zapisane komunikaty · ' : 'Aktualizacja · '}{formatSnapshotTime(snapshot.updatedAt)}
          </Text> : null}
          {pending && !snapshot ? <ActivityIndicator color={palette.accent} accessibilityLabel="Pobieranie komunikatów" /> : null}
          <FlatList
            data={notices}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <NoticeCard notice={item} />}
            ItemSeparatorComponent={Separator}
            ListEmptyComponent={!pending ? <Text style={{ color: palette.mutedText }}>
              {offline && !snapshot ? 'Komunikaty są niedostępne bez połączenia.' : 'Brak bieżących komunikatów.'}
            </Text> : undefined}
          />
        </>
      )}
    </View>
  );
}

function Separator() { return <View style={styles.separator} />; }

const styles = StyleSheet.create({
  page: { flex: 1, padding: 16, gap: 12 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headingText: { flex: 1, gap: 4 },
  title: { fontSize: 26, fontWeight: '800' },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: { flex: 1 },
  card: { padding: 14, gap: 6, borderRadius: 14, borderWidth: 1 },
  cardTitle: { fontSize: 17, fontWeight: '700' },
  body: { fontSize: 14, lineHeight: 20 },
  separator: { height: 8 },
});
