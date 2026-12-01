export interface SqliteStopRowDto {
  stop_id: number;
  stop_name: string;
  stop_lat: number;
  stop_lon: number;
  stop_accuracy: number | null;
  stop_desc: string | null;
  stop_type: string | null;
  zone_name: string | null;
  note?: string | null;
}
