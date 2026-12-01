export interface TransitNotice {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly lines: readonly string[];
  readonly startsAt: number | null;
  readonly endsAt: number | null;
}

export function isActiveNotice(notice: TransitNotice, now: number): boolean {
  return (notice.startsAt === null || notice.startsAt <= now) &&
    (notice.endsAt === null || now < notice.endsAt);
}
