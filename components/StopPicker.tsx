import { ArrowLeft, Check, Search } from 'lucide-react-native';
import { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View, type ListRenderItem } from 'react-native';

import type { Stop } from '@/src/domain/entities/Stop';
import { filterStops, getStopAreas, type StopSort, type StopTypeFilter } from '@/src/presentation/filterStops';
import { useAppPalette } from '@/src/presentation/theme';

import { AppButton } from './ui/AppButton';
import { OptionSheet, type SheetOption } from './ui/OptionSheet';

interface StopPickerProps {
  stops: Stop[];
  selectedStopId?: number;
  onSelect: (stop: Stop) => void;
  onCancel: () => void;
}

const typeOptions: SheetOption<StopTypeFilter>[] = [
  { value: 'ALL', label: 'Wszystkie typy' },
  { value: 'BUS', label: 'Autobus' },
  { value: 'TRAM', label: 'Tramwaj' },
  { value: 'UNKNOWN', label: 'Typ nieznany' },
];
const sortOptions: SheetOption<StopSort>[] = [
  { value: 'NAME', label: 'Nazwa A–Z' },
  { value: 'ID', label: 'ID rosnąco' },
];
const ALL_AREAS = '__all__';
const UNKNOWN_AREA = '__unknown__';

function stopTypeLabel(type?: string): string {
  if (type === 'BUS') return 'Autobus';
  if (type === 'TRAM') return 'Tramwaj';
  if (type === 'BUS_TRAM') return 'Autobus i tramwaj';
  return 'Typ nieznany';
}

interface StopRowProps {
  stop: Stop;
  selected: boolean;
  onSelect: (stop: Stop) => void;
}

const StopRow = memo(function StopRow({ stop, selected, onSelect }: StopRowProps) {
  const palette = useAppPalette();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${stop.stopName}, ID ${stop.stopId}`}
      onPress={() => onSelect(stop)}
      style={({ pressed }) => [
        styles.stopRow,
        { backgroundColor: palette.surface, borderColor: selected ? palette.accent : palette.border },
        pressed && styles.pressed,
      ]}>
      <View style={styles.stopInfo}>
        <Text style={[styles.stopName, { color: palette.text }]}>{stop.stopName}</Text>
        <Text style={[styles.details, { color: palette.mutedText }]}>ID {stop.stopId} · {stopTypeLabel(stop.stopType)}{stop.zoneName ? ` · ${stop.zoneName}` : ''}</Text>
      </View>
      {selected ? <Check size={20} color={palette.accent} /> : null}
    </Pressable>
  );
});

export function StopPicker({ stops, selectedStopId, onSelect, onCancel }: StopPickerProps) {
  const palette = useAppPalette();
  const [query, setQuery] = useState('');
  const [type, setType] = useState<StopTypeFilter>('ALL');
  const [area, setArea] = useState<string | null>(null);
  const [sort, setSort] = useState<StopSort>('NAME');
  const [openSheet, setOpenSheet] = useState<'type' | 'area' | 'sort' | null>(null);

  const areas = useMemo(() => getStopAreas(stops), [stops]);
  const areaOptions = useMemo<SheetOption<string>[]>(() => [
    { value: ALL_AREAS, label: 'Wszystkie obszary' },
    ...areas.map((value) => ({ value, label: value })),
    { value: UNKNOWN_AREA, label: 'Obszar nieznany' },
  ], [areas]);
  const visibleStops = useMemo(
    () => filterStops(stops, { query, type, area, sort }),
    [stops, query, type, area, sort]
  );
  const hasFilters = !!query.trim() || type !== 'ALL' || area !== null || sort !== 'NAME';
  const typeLabel = typeOptions.find((option) => option.value === type)?.label ?? 'Typ';
  const areaLabel = area === null ? 'Obszar' : area || 'Obszar nieznany';
  const sortLabel = sort === 'NAME' ? 'Nazwa A–Z' : 'ID rosnąco';

  const renderStop = useCallback<ListRenderItem<Stop>>(
    ({ item }) => <StopRow stop={item} selected={item.stopId === selectedStopId} onSelect={onSelect} />,
    [selectedStopId, onSelect]
  );

  function clearFilters() {
    setQuery('');
    setType('ALL');
    setArea(null);
    setSort('NAME');
  }

  return (
    <View style={styles.container}>
      <View style={styles.headingRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Wróć do odjazdów" onPress={onCancel} style={styles.backButton}>
          <ArrowLeft size={22} color={palette.text} />
        </Pressable>
        <Text style={[styles.title, { color: palette.text }]}>Wybierz przystanek</Text>
      </View>
      <View style={[styles.searchBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Search size={20} color={palette.mutedText} />
        <TextInput
          accessibilityLabel="Szukaj przystanku po nazwie lub ID"
          placeholder="Nazwa lub ID przystanku"
          placeholderTextColor={palette.mutedText}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          style={[styles.searchInput, { color: palette.text }]}
        />
      </View>
      <View style={styles.filterRow}>
        <View style={styles.filterButton}><AppButton label={typeLabel} onPress={() => setOpenSheet('type')} /></View>
        <View style={styles.filterButton}><AppButton label={areaLabel} onPress={() => setOpenSheet('area')} /></View>
      </View>
      <View style={styles.sortRow}>
        <Text style={[styles.count, { color: palette.mutedText }]}>{visibleStops.length} przystanków</Text>
        <View style={styles.sortButton}><AppButton label={sortLabel} onPress={() => setOpenSheet('sort')} variant="subtle" /></View>
      </View>
      {hasFilters ? (
        <Pressable accessibilityRole="button" onPress={clearFilters} style={styles.clearButton}>
          <Text style={[styles.clearText, { color: palette.accent }]}>Wyczyść filtry</Text>
        </Pressable>
      ) : null}
      <FlatList
        data={visibleStops}
        keyExtractor={(stop) => String(stop.stopId)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        renderItem={renderStop}
        ListEmptyComponent={<Text style={[styles.empty, { color: palette.mutedText }]}>Brak przystanków dla wybranych filtrów.</Text>}
      />
      <OptionSheet
        title="Typ przystanku"
        visible={openSheet === 'type'}
        options={typeOptions}
        selected={type}
        onSelect={setType}
        onClose={() => setOpenSheet(null)}
      />
      <OptionSheet
        title="Obszar"
        visible={openSheet === 'area'}
        options={areaOptions}
        selected={area === null ? ALL_AREAS : area || UNKNOWN_AREA}
        onSelect={(value) => setArea(value === ALL_AREAS ? null : value === UNKNOWN_AREA ? '' : value)}
        onClose={() => setOpenSheet(null)}
      />
      <OptionSheet
        title="Sortowanie"
        visible={openSheet === 'sort'}
        options={sortOptions}
        selected={sort}
        onSelect={setSort}
        onClose={() => setOpenSheet(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  backButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 21, fontWeight: '700', flexShrink: 1 },
  searchBox: { minHeight: 50, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 16, paddingVertical: 10 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  filterButton: { flex: 1 },
  sortRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  count: { fontSize: 13, flexShrink: 1 },
  sortButton: { minWidth: 126 },
  clearButton: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  clearText: { fontWeight: '700' },
  listContent: { paddingTop: 8, paddingBottom: 24, flexGrow: 1 },
  stopRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 8 },
  stopInfo: { flex: 1 },
  stopName: { fontSize: 16, fontWeight: '700' },
  details: { fontSize: 12, marginTop: 5 },
  empty: { textAlign: 'center', marginTop: 28 },
  pressed: { opacity: 0.7 },
});
