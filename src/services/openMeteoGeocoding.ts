import type { LocationSearchResult } from '../types/location';

const BASE_URL = 'https://geocoding-api.open-meteo.com/v1/search';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function optionalString(value: unknown): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== 'string') {
    throw new Error('Open-Meteo returned invalid location data');
  }
  return value;
}

function normalizeLocation(value: unknown): LocationSearchResult {
  if (
    !isRecord(value) ||
    typeof value.id !== 'number' ||
    !Number.isSafeInteger(value.id) ||
    value.id <= 0 ||
    typeof value.name !== 'string' ||
    value.name.trim().length === 0 ||
    typeof value.latitude !== 'number' ||
    !Number.isFinite(value.latitude) ||
    value.latitude < -90 ||
    value.latitude > 90 ||
    typeof value.longitude !== 'number' ||
    !Number.isFinite(value.longitude) ||
    value.longitude < -180 ||
    value.longitude > 180
  ) {
    throw new Error('Open-Meteo returned invalid location data');
  }

  return {
    id: value.id,
    name: value.name,
    latitude: value.latitude,
    longitude: value.longitude,
    country: optionalString(value.country),
    countryCode: optionalString(value.country_code),
    admin1: optionalString(value.admin1),
    admin2: optionalString(value.admin2),
  };
}

export async function searchLocations(query: string): Promise<LocationSearchResult[]> {
  const name = query.trim();
  if (Array.from(name).length < 2) {
    throw new Error('Location search requires at least two characters');
  }

  const params = new URLSearchParams({
    name,
    language: 'ja',
    countryCode: 'JP',
    count: '10',
  });
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10_000);

  try {
    let response: Response;
    try {
      response = await fetch(`${BASE_URL}?${params}`, { signal: controller.signal });
    } catch (error) {
      if (controller.signal.aborted) {
        throw new Error('Open-Meteo geocoding request timed out');
      }
      throw new Error(
        error instanceof Error
          ? `Open-Meteo geocoding network request failed: ${error.message}`
          : 'Open-Meteo geocoding network request failed',
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      if (controller.signal.aborted) {
        throw new Error('Open-Meteo geocoding request timed out');
      }
      if (!response.ok) {
        throw new Error(`Open-Meteo geocoding request failed: ${response.status}`);
      }
      throw new Error('Open-Meteo geocoding returned invalid JSON');
    }

    if (!response.ok || (isRecord(payload) && payload.error === true)) {
      const reason = isRecord(payload) && typeof payload.reason === 'string'
        ? `: ${payload.reason}`
        : '';
      throw new Error(`Open-Meteo geocoding request failed: ${response.status}${reason}`);
    }
    if (!isRecord(payload)) {
      throw new Error('Open-Meteo returned an invalid geocoding response');
    }
    if (payload.results === undefined) {
      return [];
    }
    if (!Array.isArray(payload.results)) {
      throw new Error('Open-Meteo returned an invalid geocoding response');
    }
    return payload.results.map(normalizeLocation);
  } finally {
    clearTimeout(timeoutId);
  }
}
