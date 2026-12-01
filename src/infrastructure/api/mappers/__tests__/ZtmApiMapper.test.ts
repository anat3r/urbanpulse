import { ZtmApiMapper } from '../ZtmApiMapper';

describe('ZtmApiMapper', () => {
  it('keeps duplicate departures uniquely keyed and uses public night route number', () => {
    const dto = {
      id: 'TRIP_9981', routeId: 401, routeShortName: 'N1',
      headsign: 'Dworzec Główny', theoreticalTime: '2026-10-15T12:10:00Z',
      delayInSeconds: 60,
    };
    const first = ZtmApiMapper.toDepartureEntity(dto, 0);
    const second = ZtmApiMapper.toDepartureEntity(dto, 1);
    expect(first.id).not.toBe(second.id);
    expect(first.routeNumber.value).toBe('N1');
  });

  it('fills a missing stop name and validates coordinates', () => {
    const stop = ZtmApiMapper.toStopEntity({
      stopId: 2072, stopName: null, stopDesc: null, stopLat: 54.352, stopLon: 18.646,
    });
    expect(stop.stopName).toBe('Przystanek #2072');
    expect(stop.coordinates.latitude).toBe(54.352);
  });
});
