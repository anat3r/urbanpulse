import { LocateFixed } from 'lucide-react-native';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentType, type RefAttributes } from 'react';
import { ActivityIndicator, Alert, AppState, Linking, StyleSheet, Text, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import type { AndroidWebViewProps } from 'react-native-webview/lib/WebViewTypes';

import { AppIconButton } from '@/components/ui/AppIconButton';
import { getContainer } from '@/src/di/container';
import type { Stop } from '@/src/domain/entities/Stop';
import { isFreshVehicle, type Vehicle } from '@/src/domain/entities/Vehicle';
import { GeoBoundingBox } from '@/src/domain/value-objects/GeoBoundingBox';
import { formatSnapshotTime } from '@/src/presentation/incidents';
import { parseMapMessage } from '@/src/presentation/mapBridge';
import { MAP_HTML } from '@/src/presentation/mapHtml';
import { useAppPalette } from '@/src/presentation/theme';
import { useStore } from '@/src/store/useStore';

const services = getContainer();
const MAP_SOURCE = { html: MAP_HTML };
const VEHICLE_REFRESH_MS = 15_000;
const MapWebView = WebView as unknown as ComponentType<AndroidWebViewProps & RefAttributes<WebView>>;

function showLocationPermissionAlert() {
  Alert.alert(
    'Wymagane uprawnienia',
    'Aplikacja potrzebuje dostępu do lokalizacji, aby wskazać Twoją pozycję na mapie.',
    [
      { text: 'Anuluj', style: 'cancel' },
      { text: 'Otwórz ustawienia', onPress: () => void Linking.openSettings().catch(() => undefined) },
    ]
  );
}

export default function MapTabScreen() {
  const palette = useAppPalette();
  const webView = useRef<WebView>(null);
  const visibleStops = useRef(new Map<number, Stop>());
  const visibleVehicles = useRef(new Map<number, Vehicle>());
  const [box, setBox] = useState<GeoBoundingBox | null>(null);
  const [revision, setRevision] = useState(0);
  const [locating, setLocating] = useState(false);
  const [ready, setReady] = useState(false);
  const [tilesAvailable, setTilesAvailable] = useState<boolean | null>(null);
  const [stopCount, setStopCount] = useState<number | null>(null);
  const [snapshotTime, setSnapshotTime] = useState<number | null>(null);
  const [observedAt, setObservedAt] = useState(() => Date.now());
  const [vehicleCount, setVehicleCount] = useState(0);
  const [feedError, setFeedError] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const favorites = useStore((state) => state.favorites);
  const pendingFavoriteIds = useStore((state) => state.pendingFavoriteIds);
  const askedForLocation = useRef(false);

  const centerOnUser = useCallback(async () => {
    setLocating(true);
    setActionError(null);
    try {
      const position = await services.locationService.getCurrentPosition();
      if (!position) {
        setActionError('Włącz uprawnienie do lokalizacji w ustawieniach telefonu.');
        showLocationPermissionAlert();
        return;
      }
      webView.current?.injectJavaScript(`window.stopScoutSetUserLocation(${position.latitude}, ${position.longitude}); true;`);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Nie udało się ustalić pozycji GPS.');
    } finally {
      setLocating(false);
    }
  }, []);

  // Ask for location the first time the map is open and ready, not on every return to the tab.
  useFocusEffect(useCallback(() => {
    if (!ready || askedForLocation.current) return;
    askedForLocation.current = true;
    void centerOnUser();
  }, [ready, centerOnUser]));

  useFocusEffect(useCallback(() => {
    let active = true;
    let fetching = false;
    async function refresh() {
      if (fetching || (AppState.currentState !== null && AppState.currentState !== 'active')) return;
      fetching = true;
      try {
        await services.monitorTransit.refreshVehicles();
        if (active) setFeedError(false);
      } catch {
        if (active) setFeedError(true);
      } finally {
        fetching = false;
        if (active) setRevision((value) => value + 1);
      }
    }
    void refresh();
    const timer = setInterval(() => void refresh(), VEHICLE_REFRESH_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    services.syncStops.refreshIfNeeded().then((stops) => {
      if (active && stops) setRevision((value) => value + 1);
    }).catch(() => undefined);
    return () => {
      active = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, []));

  useEffect(() => {
    if (!ready) return;
    webView.current?.injectJavaScript(
      `window.stopScoutSetFavoriteIds(${JSON.stringify(favorites.map((stop) => stop.stopId))}, ${JSON.stringify(pendingFavoriteIds)}); true;`
    );
  }, [favorites, pendingFavoriteIds, ready]);

  useEffect(() => {
    if (!box || !ready) return;
    let current = true;
    services.getVisibleStops.execute(box).then((stops) => {
      if (!current) return;
      visibleStops.current = new Map(stops.map((stop) => [stop.stopId, stop]));
      setStopCount(stops.length);
      const points = stops.map((stop) => ({
        id: stop.stopId, name: stop.stopName, lat: stop.coordinates.latitude, lon: stop.coordinates.longitude,
        type: stop.stopType,
      }));
      webView.current?.injectJavaScript(`window.stopScoutRenderStops(${JSON.stringify(points)}); true;`);
    }).catch(() => {
      if (current) setMapError('Nie udało się odczytać przystanków.');
    });
    services.monitorTransit.vehiclesIn(box).then((snapshot) => {
      if (!current) return;
      const vehicles = snapshot?.items ?? [];
      visibleVehicles.current = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
      setSnapshotTime(snapshot?.updatedAt ?? null);
      setVehicleCount(vehicles.length);
      const now = Date.now();
      setObservedAt(now);
      const points = vehicles.map((vehicle) => ({
        id: vehicle.id, line: vehicle.line, code: vehicle.code, destination: vehicle.destination,
        delay: vehicle.delaySeconds, lat: vehicle.coordinates.latitude, lon: vehicle.coordinates.longitude,
        fresh: isFreshVehicle(vehicle, now),
      }));
      webView.current?.injectJavaScript(`window.urbanPulseRenderVehicles(${JSON.stringify(points)}); true;`);
    }).catch(() => {
      if (current) setFeedError(true);
    });
    return () => { current = false; };
  }, [box, ready, revision]);

  function openReport(kind: 'stop' | 'vehicle', id: number, label: string) {
    router.push({ pathname: '/report', params: { kind, id: String(id), label } });
  }

  async function addFavorite(stop: Stop) {
    if (!useStore.getState().currentUser) {
      router.push('/auth');
      return;
    }
    try {
      await useStore.getState().addFavorite(stop);
      setActionError(null);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Nie udało się zapisać przystanku.');
    }
  }

  function confirmRemoveFavorite(stop: Stop) {
    Alert.alert('Usunąć z ulubionych?', stop.stopName, [
      { text: 'Anuluj', style: 'cancel' },
      { text: 'Usuń', style: 'destructive', onPress: () => {
        void useStore.getState().removeFavorite(stop.stopId).catch(() => setActionError('Nie udało się usunąć przystanku.'));
      } },
    ]);
  }

  function handleMessage(event: WebViewMessageEvent) {
    const message = parseMapMessage(event.nativeEvent.data);
    if (!message) return;
    if (message.kind === 'error') {
      setMapError('Nie udało się uruchomić mapy.');
      return;
    }
    if (message.kind === 'viewport') {
      setReady(true);
      setMapError(null);
      setBox(message.box);
      return;
    }
    if (message.kind === 'tiles') {
      setTilesAvailable(message.available);
      return;
    }
    if (message.kind === 'vehicle') {
      const vehicle = visibleVehicles.current.get(message.id);
      if (vehicle && isFreshVehicle(vehicle, Date.now())) {
        openReport('vehicle', vehicle.id, `Linia ${vehicle.line} · ${vehicle.code}`);
      }
      return;
    }
    const stop = visibleStops.current.get(message.id);
    if (!stop) return;
    if (message.action === 'ADD_FAVORITE') void addFavorite(stop);
    if (message.action === 'REMOVE_FAVORITE') confirmRemoveFavorite(stop);
    if (message.action === 'REPORT_STOP') openReport('stop', stop.stopId, stop.stopName);
    if (message.action === 'OPEN_DEPARTURES') {
      router.navigate({ pathname: '/', params: { stopId: String(stop.stopId) } });
    }
  }

  const cachedVehicles = feedError || (snapshotTime !== null && observedAt - snapshotTime > 120_000);
  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <MapWebView
        ref={webView}
        source={MAP_SOURCE}
        originWhitelist={['*']}
        applicationNameForUserAgent="UrbanPulse/1.0"
        onMessage={handleMessage}
        onShouldStartLoadWithRequest={(request) => {
          if (request.url === 'about:blank' || request.url.startsWith('data:text/html')) return true;
          if (request.url === 'https://www.openstreetmap.org/copyright') {
            void Linking.openURL(request.url).catch(() => setActionError('Nie można otworzyć informacji o mapie.'));
          }
          return false;
        }}
        onError={() => setMapError('Nie udało się uruchomić mapy.')}
        style={styles.map}
      />
      <View style={styles.location}>
        <AppIconButton icon={LocateFixed} label="Pokaż moją lokalizację" onPress={() => void centerOnUser()} loading={locating} disabled={!ready} />
      </View>
      {!ready && !mapError ? <View pointerEvents="none" style={styles.loading}><ActivityIndicator color={palette.accent} /></View> : null}
      {(ready || mapError) ? <View pointerEvents="none" style={[styles.status, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        {mapError || actionError ? <Text style={{ color: palette.danger }}>{mapError || actionError}</Text> : null}
        {snapshotTime !== null ? (
          <Text style={[styles.statusTitle, { color: palette.text }]}>
            {cachedVehicles ? 'Zapisane pozycje' : 'Pojazdy w obszarze'} · {vehicleCount} · {formatSnapshotTime(snapshotTime)}
          </Text>
        ) : <Text style={{ color: palette.mutedText }}>{feedError ? 'Pozycje pojazdów niedostępne bez sieci.' : 'Pobieranie pozycji pojazdów…'}</Text>}
        {tilesAvailable === false ? <Text style={{ color: palette.mutedText }}>Podkład niedostępny · widok schematyczny</Text> : null}
        {box && !box.shouldRenderMarkers() ? <Text style={{ color: palette.mutedText }}>Powiększ, aby zobaczyć przystanki.</Text>
          : stopCount === 0 ? <Text style={{ color: palette.mutedText }}>Brak przystanków w tym obszarze.</Text> : null}
      </View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  location: { position: 'absolute', top: 16, right: 16 },
  loading: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  status: { position: 'absolute', bottom: 24, left: 16, right: 16, gap: 4, padding: 10, borderWidth: 1, borderRadius: 12 },
  statusTitle: { fontWeight: '700' },
});
