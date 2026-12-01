import { Coordinates } from '../Coordinates';
import { GeoBoundingBox } from '../GeoBoundingBox';

describe('GeoBoundingBox', () => {
  it('rejects invalid bounds and zoom', () => {
    expect(() => new GeoBoundingBox(55, 54, 18, 19, 15)).toThrow();
    expect(() => new GeoBoundingBox(54, 55, 19, 18, 15)).toThrow();
    expect(() => new GeoBoundingBox(54, 55, 18, 19, -1)).toThrow();
  });

  it('shows markers from zoom 15 and includes border points', () => {
    const low = new GeoBoundingBox(54.3, 54.4, 18.5, 18.7, 14);
    const high = new GeoBoundingBox(54.3, 54.4, 18.5, 18.7, 15);
    expect(low.shouldRenderMarkers()).toBe(false);
    expect(high.shouldRenderMarkers()).toBe(true);
    expect(high.contains(new Coordinates(54.3, 18.5))).toBe(true);
    expect(high.contains(new Coordinates(54.45, 18.6))).toBe(false);
  });
});
