import { Coordinates } from '../Coordinates';

describe('Coordinates', () => {
  it('validates geographic ranges and accuracy', () => {
    expect(new Coordinates(54.352, 18.646, 5).accuracy).toBe(5);
    expect(() => new Coordinates(95, 18)).toThrow();
    expect(() => new Coordinates(54, 185)).toThrow();
    expect(() => new Coordinates(NaN, 18)).toThrow();
    expect(() => new Coordinates(54, 18, -1)).toThrow();
  });

  it('compares values and calculates Haversine distance', () => {
    const gdansk = new Coordinates(54.352, 18.646);
    const sopot = new Coordinates(54.4418, 18.56);
    expect(gdansk.equals(new Coordinates(54.352, 18.646))).toBe(true);
    expect(gdansk.equals(sopot)).toBe(false);
    expect(gdansk.equals(null)).toBe(false);
    expect(gdansk.distanceToInMeters(gdansk)).toBe(0);
    expect(gdansk.distanceToInMeters(sopot)).toBeGreaterThan(11000);
    expect(gdansk.distanceToInMeters(sopot)).toBeLessThan(12000);
  });
});
