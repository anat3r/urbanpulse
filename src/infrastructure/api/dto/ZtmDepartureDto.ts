export interface ZtmDepartureDto {
  id?: string;
  routeId: number | string;
  routeShortName?: string | null;
  headsign: string;
  theoreticalTime: string;
  estimatedTime?: string | null;
  delayInSeconds?: number | null;
  trip?: number | string | null;
  [key: string]: unknown;
}
