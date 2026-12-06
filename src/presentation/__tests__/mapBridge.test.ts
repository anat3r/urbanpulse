import { parseMapMessage } from '../mapBridge';

it('accepts a valid viewport and rejects inverted bounds and unsupported window messages', () => {
  const box = { type: 'VIEWPORT', minLat: 54.3, maxLat: 54.4, minLon: 18.5, maxLon: 18.7, zoom: 15 };
  expect(parseMapMessage(JSON.stringify(box))).toMatchObject({ kind: 'viewport', box: { zoomLevel: 15 } });
  expect(parseMapMessage(JSON.stringify({ ...box, minLat: 54.5 }))).toBeNull();
  expect(parseMapMessage('{')).toBeNull();
  expect(parseMapMessage(JSON.stringify({ type: 'OPEN_URL', url: 'https://example.com' }))).toBeNull();
});

it('accepts only positive numeric stop and vehicle identifiers', () => {
  expect(parseMapMessage('{"type":"REPORT_VEHICLE","vehicleId":45}')).toEqual({ kind: 'vehicle', id: 45 });
  expect(parseMapMessage('{"type":"REPORT_STOP","stopId":19}')).toEqual({ kind: 'stop', action: 'REPORT_STOP', id: 19 });
  expect(parseMapMessage('{"type":"REPORT_VEHICLE","vehicleId":"45"}')).toBeNull();
  expect(parseMapMessage('{"type":"REPORT_STOP","stopId":0}')).toBeNull();
});
