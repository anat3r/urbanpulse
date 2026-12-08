import { Flag, Heart, RefreshCw, Search, SunMoon, UserRound } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View, type ListRenderItem } from 'react-native';

import DepartureCard from '@/components/DepartureCard';
import { FavoriteHeartButton } from '@/components/FavoriteHeartButton';
import { FavoritesCounter } from '@/components/FavoritesCounter';
import { StopPicker } from '@/components/StopPicker';
import { AppButton } from '@/components/ui/AppButton';
import { AppIconButton } from '@/components/ui/AppIconButton';
import { OptionSheet } from '@/components/ui/OptionSheet';
import { getContainer } from '@/src/di/container';
import type { Departure } from '@/src/domain/entities/Departure';
import type { Stop } from '@/src/domain/entities/Stop';
import { formatDepartureTime } from '@/src/presentation/formatDepartureTime';
import { formatSnapshotTime } from '@/src/presentation/incidents';
import { useAppPalette } from '@/src/presentation/theme';
import { useThemePreference, type ThemePreference } from '@/src/presentation/themePreference';
import { useStore } from '@/src/store/useStore';

const services = getContainer();

const renderDeparture: ListRenderItem<Departure> = ({ item }) => (
  <DepartureCard
    routeId={item.routeNumber.value}
    headsign={item.headsign}
    theoreticalTime={formatDepartureTime(item.theoreticalTime)}
    delayInSeconds={item.delay.seconds}
  />
);

export default function HomeScreen() {
  const palette = useAppPalette();
  const { preference, setPreference } = useThemePreference();
  const { stopId: requestedStopId } = useLocalSearchParams<{ stopId?: string }>();
  const [stops, setStops] = useState<Stop[]>([]);
  const [selectedStop, setSelectedStop] = useState<Stop | null>(null);
  const [selectingStop, setSelectingStop] = useState(false);
  const [stopsLoading, setStopsLoading] = useState(true);
  const [stopsError, setStopsError] = useState<string | null>(null);
  const [stopsVersion, setStopsVersion] = useState(0);
  const [departures, setDepartures] = useState<readonly Departure[]>([]);
  const [departuresForStopId, setDeparturesForStopId] = useState<number | null>(null);
  const [departuresLoading, setDeparturesLoading] = useState(false);
  const [departuresError, setDeparturesError] = useState<string | null>(null);
  const [departureSnapshot, setDepartureSnapshot] = useState<{ stopId: number; time: number; cached: boolean } | null>(null);
  const [departuresVersion, setDeparturesVersion] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);

  const currentUser = useStore((state) => state.currentUser);
  const favorites = useStore((state) => state.favorites);
  const pendingFavoriteIds = useStore((state) => state.pendingFavoriteIds);
  const activeStop = requestedStopId
    ? stops.find((stop) => stop.stopId === Number(requestedStopId))
      ?? favorites.find((stop) => stop.stopId === Number(requestedStopId))
      ?? null
    : selectedStop;
  const isFavorite = activeStop !== null && favorites.some((stop) => stop.stopId === activeStop.stopId);
  const favoritePending = activeStop !== null && pendingFavoriteIds.includes(activeStop.stopId);

  useEffect(() => {
    let active = true;
    services.syncStops.execute().then((loadedStops) => {
      if (!active) return;
      setStops(loadedStops);
      setSelectedStop((current) =>
        loadedStops.find((stop) => stop.stopId === current?.stopId) ??
        loadedStops.find((stop) => stop.stopId === 2072) ??
        loadedStops[0] ?? null
      );
      setSelectingStop(loadedStops.length === 0);

      services.syncStops.refreshIfNeeded().then((updatedStops) => {
        if (!active || !updatedStops) return;
        setStops(updatedStops);
        setSelectedStop((current) => updatedStops.find((stop) => stop.stopId === current?.stopId) ?? updatedStops[0] ?? null);
      }).catch(() => undefined);
    }).catch((cause: unknown) => {
      if (active) setStopsError(cause instanceof Error ? cause.message : 'Nie udało się pobrać przystanków.');
    }).finally(() => {
      if (active) setStopsLoading(false);
    });
    return () => { active = false; };
  }, [stopsVersion]);

  const selectedStopId = activeStop?.stopId;
  useEffect(() => {
    if (selectedStopId === undefined) return;
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setDeparturesLoading(true);
        setDeparturesError(null);
      }
    });
    const stopId = selectedStopId;
    async function loadDepartures() {
      const monitor = services.monitorTransit;
      const cached = await monitor.readDepartures(stopId).catch(() => null);
      if (!active) return;
      if (cached) {
        setDepartures(cached.items);
        setDeparturesForStopId(stopId);
        setDepartureSnapshot({ stopId, time: cached.updatedAt, cached: true });
      }
      try {
        const live = await monitor.refreshDepartures(stopId);
        if (!active) return;
        setDepartures(live.items);
        setDeparturesForStopId(stopId);
        setDepartureSnapshot({ stopId, time: live.updatedAt, cached: false });
      } catch {
        if (active) {
          if (cached) setDeparturesError('Brak połączenia z ZTM. Wyświetlamy zapisane odjazdy.');
          else setDeparturesError('Nie można pobrać odjazdów. Brak zapisanych danych dla tego przystanku.');
        }
      } finally {
        if (active) setDeparturesLoading(false);
      }
    }
    void loadDepartures();
    return () => { active = false; };
  }, [selectedStopId, departuresVersion]);

  async function toggleFavorite() {
    if (!activeStop) return;
    if (!currentUser) {
      router.push('/auth');
      return;
    }
    setActionError(null);
    try {
      if (isFavorite) await useStore.getState().removeFavorite(activeStop.stopId);
      else await useStore.getState().addFavorite(activeStop);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Nie udało się zapisać przystanku.');
    }
  }

  const selectStop = useCallback((stop: Stop) => {
    if (requestedStopId) router.setParams({ stopId: '' });
    setSelectedStop(stop);
    setSelectingStop(false);
    setDepartures([]);
    setActionError(null);
  }, [requestedStopId]);

  function retryStops() {
    setStopsLoading(true);
    setStopsError(null);
    setStopsVersion((value) => value + 1);
  }

  function refreshDepartures() {
    if (departuresLoading || !activeStop) return;
    setDeparturesVersion((value) => value + 1);
  }

  const visibleDepartures = departuresForStopId === selectedStopId ? departures : [];

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      {selectingStop ? (
        <StopPicker
          stops={stops}
          selectedStopId={selectedStopId}
          onSelect={selectStop}
          onCancel={() => setSelectingStop(false)}
        />
      ) : (
        <>
          <View style={styles.topActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Otwórz ulubione przystanki"
              onPress={() => router.push(currentUser ? '/favorites' : '/auth')}
              style={({ pressed }) => [
                styles.favoritesButton,
                { backgroundColor: palette.surface, borderColor: palette.border },
                pressed && styles.pressed,
              ]}>
              <Heart size={18} color={palette.accent} />
              <FavoritesCounter />
            </Pressable>
            <AppIconButton
              icon={SunMoon}
              label="Zmień motyw aplikacji"
              onPress={() => setThemeMenuOpen(true)}
            />
            <AppIconButton
              icon={UserRound}
              label={currentUser ? `Konto: ${currentUser.username}` : 'Zaloguj lub zarejestruj się'}
              onPress={() => currentUser ? setAccountMenuOpen(true) : router.push('/auth')}
            />
          </View>

          {stopsLoading && stops.length === 0 ? <ActivityIndicator accessibilityLabel="Ładowanie przystanków" color={palette.accent} /> : null}
          {stopsError ? (
            <View style={[styles.messageBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Text style={[styles.error, { color: palette.danger }]}>{stopsError}</Text>
              <AppButton label="Ponów pobieranie przystanków" onPress={retryStops} />
            </View>
          ) : null}

          {activeStop ? (
            <>
              <View style={[styles.stopCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                <View style={styles.stopHeading}>
                  <View style={styles.stopTitleArea}>
                    <Text style={[styles.stopName, { color: palette.text }]}>{activeStop.stopName}</Text>
                    <Text style={[styles.stopId, { color: palette.mutedText }]}>Przystanek ID {activeStop.stopId}</Text>
                  </View>
                  <FavoriteHeartButton
                    active={isFavorite}
                    pending={favoritePending}
                    onPress={toggleFavorite}
                    stopName={activeStop.stopName}
                  />
                </View>
                <AppButton label="Zmień przystanek" icon={Search} onPress={() => setSelectingStop(true)} />
                <AppButton label="Zgłoś incydent" variant="subtle" icon={Flag}
                  onPress={() => router.push({ pathname: '/report', params: {
                    kind: 'stop', id: String(activeStop.stopId), label: activeStop.stopName,
                  } })} />
              </View>
              {actionError ? <Text style={[styles.error, { color: palette.danger }]}>{actionError}</Text> : null}
              <View style={styles.listHeading}>
                <Text style={[styles.listTitle, { color: palette.text }]}>Najbliższe odjazdy</Text>
                <AppIconButton icon={RefreshCw} label="Odśwież odjazdy" onPress={refreshDepartures} loading={departuresLoading && visibleDepartures.length > 0} />
              </View>
              {departuresLoading && visibleDepartures.length === 0 ? <ActivityIndicator accessibilityLabel="Ładowanie odjazdów" color={palette.accent} /> : null}
              {departureSnapshot && departureSnapshot.stopId === selectedStopId ? (
                <Text style={{ color: palette.mutedText }}>
                  {departureSnapshot.cached ? 'Zapisane · ' : 'Aktualizacja · '}{formatSnapshotTime(departureSnapshot.time)}
                </Text>
              ) : null}
              {departuresError ? <Text style={[styles.error, { color: palette.danger }]}>{departuresError}</Text> : null}
              <FlatList
                data={visibleDepartures}
                keyExtractor={(departure) => departure.id}
                onRefresh={refreshDepartures}
                refreshing={departuresLoading}
                renderItem={renderDeparture}
                ListEmptyComponent={!departuresLoading && !departuresError
                  ? <Text style={[styles.empty, { color: palette.mutedText }]}>Brak najbliższych odjazdów.</Text>
                  : undefined}
                contentContainerStyle={styles.listContent}
              />
            </>
          ) : !stopsLoading && !stopsError ? (
            <View style={[styles.messageBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Text style={[styles.empty, { color: palette.mutedText }]}>Brak dostępnych przystanków.</Text>
              <AppButton label="Wybierz przystanek" onPress={() => setSelectingStop(true)} />
            </View>
          ) : null}
        </>
      )}
      <OptionSheet
        title="Motyw aplikacji"
        visible={themeMenuOpen}
        options={[
          { value: 'system', label: 'Jak w telefonie' },
          { value: 'light', label: 'Jasny' },
          { value: 'dark', label: 'Ciemny' },
        ]}
        selected={preference}
        onSelect={(value: ThemePreference) => {
          void setPreference(value).catch(() => setActionError('Nie udało się zapisać motywu aplikacji.'));
        }}
        onClose={() => setThemeMenuOpen(false)}
      />
      <OptionSheet
        title={currentUser ? `Konto: ${currentUser.username}` : 'Konto'}
        visible={accountMenuOpen}
        options={[{ value: 'logout', label: 'Wyloguj' }]}
        selected=""
        onSelect={() => useStore.getState().setUser(null)}
        onClose={() => setAccountMenuOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  topActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 },
  favoritesButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14 },
  stopCard: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 14, marginBottom: 16 },
  stopHeading: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  stopTitleArea: { flex: 1 },
  stopName: { fontSize: 21, fontWeight: '700' },
  stopId: { fontSize: 13, marginTop: 5 },
  listHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  listTitle: { fontSize: 18, fontWeight: '700', flexShrink: 1 },
  listContent: { flexGrow: 1, paddingBottom: 20 },
  messageBox: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 12, marginBottom: 16 },
  error: { marginBottom: 12, fontSize: 14 },
  empty: { textAlign: 'center', marginTop: 24, fontSize: 14 },
  pressed: { opacity: 0.7 },
});
