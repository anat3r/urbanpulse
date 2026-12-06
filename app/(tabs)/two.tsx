import { LocateFixed } from 'lucide-react-native';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentType, type RefAttributes } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import type { AndroidWebViewProps } from 'react-native-webview/lib/WebViewTypes';

import { AppIconButton } from '@/components/ui/AppIconButton';
import { getContainer } from '@/src/di/container';
import type { Stop } from '@/src/domain/entities/Stop';
import { GeoBoundingBox } from '@/src/domain/value-objects/GeoBoundingBox';
import { MAP_HTML } from '@/src/presentation/mapHtml';
import { useAppPalette } from '@/src/presentation/theme';
import { useStore } from '@/src/store/useStore';

const services = getContainer();
// WebView 14.0.1 intersects platform-specific props into `never` under TypeScript 6.
const MapWebView = WebView as unknown as ComponentType<AndroidWebViewProps & RefAttributes<WebView>>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export default function MapTabScreen() {
  const palette = useAppPalette();
  const webView = useRef<WebView>(null);
  const stopsReady = useRef<Promise<boolean> | null>(null);
  const visibleStops = useRef(new Map<number, Stop>());
  const requestVersion = useRef(0);
  const [locationLoading, setLocationLoading] = useState(false);
  const [mapLoading, setMapLoading] = useState(true);
  const [zoom, setZoom] = useState(14);
  const [markerCount, setMarkerCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const favorites = useStore((state) => state.favorites);
  const pendingFavoriteIds = useStore((state) => state.pendingFavoriteIds);

  useEffect(() => {
    if (!mapLoading) {
      webView.current?.injectJavaScript(
        `window.stopScoutSetFavoriteIds(${JSON.stringify(favorites.map((stop) => stop.stopId))}, ${JSON.stringify(pendingFavoriteIds)}); true;`
      );
    }
  }, [favorites, pendingFavoriteIds, mapLoading]);

  useEffect(() => {
    stopsReady.current = services.syncStops.execute().then(
      () => true,
      (cause: unknown) => {
        setError(cause instanceof Error ? cause.message : 'Nie udało się pobrać przystanków.');
        return false;
      }
    );
  }, []);

  async function updateViewport(message: Record<string, unknown>) {
    const values = [message.minLat, message.maxLat, message.minLon, message.maxLon, message.zoom];
    if (!values.every((value) => typeof value === 'number' && Number.isFinite(value))) return;
    setZoom(message.zoom as number);
    const version = ++requestVersion.current;
    try {
      const box = new GeoBoundingBox(
        message.minLat as number, message.maxLat as number,
        message.minLon as number, message.maxLon as number, message.zoom as number
      );
      if (!(await stopsReady.current)) return;
      const stops = await services.getVisibleStops.execute(box);
      if (version !== requestVersion.current) return;
      visibleStops.current = new Map(stops.map((stop) => [stop.stopId, stop]));
      setMarkerCount(stops.length);
      const payload = stops.map((stop) => ({
        id: stop.stopId, name: stop.stopName,
        lat: stop.coordinates.latitude, lon: stop.coordinates.longitude,
        type: stop.stopType,
      }));
      webView.current?.injectJavaScript(`window.stopScoutRenderStops(${JSON.stringify(payload)}); true;`);
      setError(null);
    } catch (cause) {
      if (version === requestVersion.current) {
        setError(cause instanceof Error ? cause.message : 'Nie udało się wyświetlić przystanków.');
      }
    }
  }

  async function addFavorite(stopId: number) {
    const stop = visibleStops.current.get(stopId);
    if (!stop) return;
    if (!useStore.getState().currentUser) {
      router.push('/auth');
      return;
    }
    try {
      await useStore.getState().addFavorite(stop);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Nie udało się zapisać przystanku.');
    }
  }

  function confirmRemoveFavorite(stopId: number) {
    const stop = visibleStops.current.get(stopId);
    if (!stop) return;
    Alert.alert(
      'Usunąć z ulubionych?',
      stop.stopName,
      [
        { text: 'Anuluj', style: 'cancel' },
        {
          text: 'Usuń', style: 'destructive',
          onPress: () => {
            void useStore.getState().removeFavorite(stopId).catch((cause: unknown) => {
              setError(cause instanceof Error ? cause.message : 'Nie udało się usunąć przystanku.');
            });
          },
        },
      ]
    );
  }

  function handleMessage(event: WebViewMessageEvent) {
    let message: unknown;
    try { message = JSON.parse(event.nativeEvent.data); } catch { return; }
    if (!isRecord(message)) return;
    if (message.type === 'MAP_ERROR') {
      setError('Nie udało się wczytać mapy. Sprawdź połączenie z internetem.');
      return;
    }
    if (message.type === 'VIEWPORT') void updateViewport(message);
    const stopId = message.stopId;
    if (typeof stopId !== 'number' || !Number.isSafeInteger(stopId) || !visibleStops.current.has(stopId)) return;
    if (message.type === 'ADD_FAVORITE') void addFavorite(stopId);
    if (message.type === 'REMOVE_FAVORITE') confirmRemoveFavorite(stopId);
    if (message.type === 'OPEN_DEPARTURES') {
      router.replace({ pathname: '/', params: { stopId: String(stopId) } });
    }
  }

  async function centerOnUser() {
    setLocationLoading(true);
    setError(null);
    try {
      const position = await services.locationService.getCurrentPosition();
      if (!position) {
        setError('Zezwól aplikacji na dostęp do lokalizacji, aby zobaczyć swoją pozycję.');
        return;
      }
      webView.current?.injectJavaScript(
        `window.stopScoutSetUserLocation(${position.latitude}, ${position.longitude}); true;`
      );
    } catch {
      setError('Nie udało się pobrać aktualnej pozycji. Sprawdź ustawienia lokalizacji.');
    } finally {
      setLocationLoading(false);
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <MapWebView
        ref={webView}
        source={{ html: MAP_HTML, baseUrl: 'https://unpkg.com' }}
        originWhitelist={['*']}
        onMessage={handleMessage}
        onLoadEnd={() => setMapLoading(false)}
        onError={() => { setMapLoading(false); setError('Nie udało się wczytać mapy. Sprawdź połączenie z internetem.'); }}
        style={styles.map}
      />
      <View style={styles.locationButton}>
        <AppIconButton icon={LocateFixed} label="Pokaż moją lokalizację" onPress={() => void centerOnUser()} loading={locationLoading} disabled={mapLoading} />
      </View>
      {mapLoading ? <View style={styles.loading}><ActivityIndicator color={palette.accent} /></View> : null}
      {error ? (
        <View style={[styles.error, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={{ color: palette.danger }}>{error}</Text>
        </View>
      ) : !mapLoading && (zoom < GeoBoundingBox.MIN_ZOOM_FOR_MARKERS || markerCount === 0) ? (
        <View style={[styles.error, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={{ color: palette.mutedText }}>
            {zoom < GeoBoundingBox.MIN_ZOOM_FOR_MARKERS
              ? 'Powiększ mapę, aby zobaczyć przystanki.'
              : 'Brak przystanków w widocznym obszarze.'}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  locationButton: { position: 'absolute', top: 16, right: 16 },
  loading: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  error: { position: 'absolute', bottom: 16, left: 16, right: 16, borderWidth: 1, borderRadius: 12, padding: 12 },
});
