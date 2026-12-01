const TIMEOUT_MS = 8_000;

export async function requestJson(url: string, label: string): Promise<unknown> {
  const request = new AbortController();
  const timeout = setTimeout(() => request.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: request.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const value: unknown = await response.json();
    return value;
  } catch (cause) {
    throw new Error(`Nie udało się pobrać danych ZTM (${label}).`, { cause });
  } finally {
    clearTimeout(timeout);
  }
}
