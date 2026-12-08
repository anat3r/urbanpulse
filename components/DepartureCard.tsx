import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { RouteNumber } from '@/src/domain/value-objects/RouteNumber';
import { useAppPalette } from '@/src/presentation/theme';

import { DelayHighlight } from './DelayHighlight';

interface DepartureCardProps {
  routeId: number | string;
  headsign: string;
  theoreticalTime: string;
  delayInSeconds: number | null;
}

function DepartureCard({
  routeId,
  headsign,
  theoreticalTime,
  delayInSeconds,
}: DepartureCardProps) {
  const palette = useAppPalette();
  const routeNumber = new RouteNumber(routeId);

  return (
    <View style={[styles.cardContainer, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <View style={[styles.routeBadge, { backgroundColor: palette.accentSurface }]}>
        <Text style={[styles.routeText, { color: palette.accent }]}>{routeNumber.value}</Text>
      </View>
      <View style={styles.infoContainer}>
        <Text style={[styles.headsign, { color: palette.text }]}>{headsign}</Text>
        <View style={styles.timeRow}>
          <Text style={[styles.timeText, { color: palette.mutedText }]}>Planowo: {theoreticalTime} • </Text>
          <DelayHighlight delayInSeconds={delayInSeconds} />
        </View>
      </View>
    </View>
  );
}

export default memo(DepartureCard);

const styles = StyleSheet.create({
  cardContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    elevation: 3,
    marginBottom: 12,
  },
  routeBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  routeText: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  infoContainer: {
    flex: 1,
  },
  headsign: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  timeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  timeText: {
    fontSize: 12,
  },
});
