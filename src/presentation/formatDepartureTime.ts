export function formatDepartureTime(time: string): string {
  const value = time.trim();
  if (/^([01]?\d|2[0-3]):[0-5]\d$/.test(value)) return value;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}
