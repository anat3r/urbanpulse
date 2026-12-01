import type { Departure } from '../domain/entities/Departure';
import type { IZtmApiRepository } from '../domain/repositories/IZtmApiRepository';

function departureTimestamp(time: string, now: number): number | null {
  const value = time.trim();
  const clockTime = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value);

  if (clockTime) {
    const date = new Date(now);
    date.setHours(Number(clockTime[1]), Number(clockTime[2]), 0, 0);

    // A bare HH:mm has no date; choose the nearest local occurrence around midnight.
    const timestamps = [-1, 0, 1].map((dayOffset) => {
      const candidate = new Date(date);
      candidate.setDate(candidate.getDate() + dayOffset);
      return candidate.getTime();
    });
    return timestamps.reduce((nearest, candidate) =>
      Math.abs(candidate - now) < Math.abs(nearest - now) ? candidate : nearest
    );
  }

  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

export class GetLiveDeparturesUseCase {
  constructor(private readonly apiRepo: IZtmApiRepository) {}

  public async execute(stopId: number): Promise<Departure[]> {
    const departures = await this.apiRepo.fetchDepartures(stopId);
    const now = Date.now();

    return departures.filter((departure) => {
      const time = departure.estimatedTime || departure.theoreticalTime;
      const timestamp = departureTimestamp(time, now);

      // Keep a departure whose time cannot be parsed, as in the course example.
      return timestamp === null || timestamp >= now - 120_000;
    });
  }
}
