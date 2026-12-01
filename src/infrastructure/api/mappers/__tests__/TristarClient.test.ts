import { parseNoticeFeed, parseVehicleFeed, parseZtmInstant } from '../../TristarClient';

describe('TRISTAR feeds', () => {
  const update = '2026-12-01T14:35:16Z';
  const position = {
    generated: '2026-12-01T14:35:13Z', vehicleId: 146155, vehicleCode: '8053',
    routeShortName: '507', delay: -10, lat: 54.2614, lon: 18.6744, headsign: 'Pruszcz',
  };

  it('uses the public route, accepts early running and keeps the newest duplicate', () => {
    const data = parseVehicleFeed({ lastUpdate: update, vehicles: [
      position, { ...position, generated: update, delay: -15 }, { ...position, vehicleId: 2, lat: 100 },
    ] });
    expect(data.items).toHaveLength(1);
    expect(data.items[0]).toMatchObject({ id: 146155, code: '8053', line: '507', delaySeconds: -15, updatedAt: Date.parse(update) });
  });

  it('distinguishes an empty snapshot from a malformed non-empty response', () => {
    expect(parseVehicleFeed({ lastUpdate: update, vehicles: [] }).items).toEqual([]);
    expect(() => parseVehicleFeed({ lastUpdate: update, vehicles: [{ lat: 0 }] })).toThrow();
  });

  it('normalizes UTC offsets and rejects impossible dates', () => {
    expect(parseZtmInstant('2026-12-01 15:35:16+01:00')).toBe(Date.parse(update));
    expect(parseZtmInstant('2026-02-30T12:00:00Z')).toBeNull();
    expect(parseZtmInstant(undefined)).toBeNull();
  });

  it('accepts empty BSK responses and reads documented notices as plain text', () => {
    const metadata = { generationDate: update };
    expect(parseNoticeFeed({ metadata, results: [] }).items).toEqual([]);
    const notices = parseNoticeFeed({ metadata, results: [{
      title: 'Zmiana &amp; objazd', content: '<p>Linia 8.</p><script>ignore</script>',
      lineNumbers: ['8', '8', '12'], publishFrom: update, publishTo: null,
    }] });
    expect(notices.items).toEqual([expect.objectContaining({
      title: 'Zmiana & objazd', description: 'Linia 8.', lines: ['8', '12'], endsAt: null,
    })]);
  });
});
