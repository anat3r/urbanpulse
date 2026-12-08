import { DepartureDelay } from '../DepartureDelay';

describe('DepartureDelay', () => {
  it('treats missing and nonpositive values as on time', () => {
    for (const value of [null, undefined, 0, -45]) {
      const delay = new DepartureDelay(value);
      expect(delay.severity).toBe('ON_TIME');
      expect(delay.formattedText).toBe('Na czas');
      expect(delay.shouldAnimate).toBe(false);
    }
  });

  it('treats non-finite values as on time', () => {
    for (const value of [NaN, Infinity, -Infinity]) {
      const delay = new DepartureDelay(value);
      expect(delay.seconds).toBe(0);
      expect(delay.formattedText).toBe('Na czas');
      expect(delay.shouldAnimate).toBe(false);
    }
  });

  it('keeps minor delays in seconds and animates major delays in minutes', () => {
    expect(new DepartureDelay(119).formattedText).toBe('+119s');
    expect(new DepartureDelay(119).shouldAnimate).toBe(false);
    expect(new DepartureDelay(120).severity).toBe('MAJOR');
    expect(new DepartureDelay(120).shouldAnimate).toBe(true);
    expect(new DepartureDelay(179).formattedText).toBe('+2 min');
  });

  it('compares by seconds', () => {
    expect(new DepartureDelay(90).equals(new DepartureDelay(90))).toBe(true);
    expect(new DepartureDelay(90).equals(new DepartureDelay(120))).toBe(false);
    expect(new DepartureDelay(90).equals(null)).toBe(false);
  });
});
