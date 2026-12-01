import { RouteNumber } from '../RouteNumber';

describe('RouteNumber', () => {
  it('normalizes TRISTAR prefixes and keeps ordinary numbers', () => {
    expect(new RouteNumber(10177).value).toBe('177');
    expect(new RouteNumber('20210').value).toBe('210');
    expect(new RouteNumber(199).value).toBe('199');
  });

  it('normalizes night lines and handles empty input', () => {
    const night = new RouteNumber(' n1 ');
    expect(night.value).toBe('N1');
    expect(night.isNightLine()).toBe(true);
    expect(new RouteNumber('t1').isNightLine()).toBe(false);
    expect(new RouteNumber(null).value).toBe('?');
    expect(new RouteNumber('  ').value).toBe('?');
  });

  it('compares normalized values', () => {
    expect(new RouteNumber(10177).equals(new RouteNumber('177'))).toBe(true);
    expect(new RouteNumber(10177).equals(new RouteNumber(12))).toBe(false);
    expect(new RouteNumber(10177).equals(null)).toBe(false);
  });
});
