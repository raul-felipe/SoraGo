import type {
  CloudForecast,
  CloudForecastHour,
  ForecastRequest,
} from '../types/forecast';

const BASE_URL = 'https://api.open-meteo.com/v1/forecast';
const TIMEZONE = 'Asia/Tokyo';
const HOURLY_VARIABLES = [
  'cloud_cover',
  'cloud_cover_low',
  'cloud_cover_mid',
  'cloud_cover_high',
];

type OpenMeteoResponse = {
  latitude?: unknown;
  longitude?: unknown;
  timezone?: unknown;
  hourly?: {
    time?: unknown;
    cloud_cover?: unknown;
    cloud_cover_low?: unknown;
    cloud_cover_mid?: unknown;
    cloud_cover_high?: unknown;
  };
  error?: unknown;
  reason?: unknown;
};

function assertCoordinate(name: 'latitude' | 'longitude', value: number): void {
  if (!Number.isFinite(value)) {
    throw new Error(`${name} must be a finite number`);
  }

  const minimum = name === 'latitude' ? -90 : -180;
  const maximum = name === 'latitude' ? 90 : 180;
  if (value < minimum || value > maximum) {
    throw new Error(`${name} must be between ${minimum} and ${maximum}`);
  }
}

function normalizePercentageArray(value: unknown, length: number): Array<number | null> {
  if (value === undefined) {
    return Array.from({ length }, () => null);
  }

  if (!Array.isArray(value) || value.length !== length) {
    throw new Error('Open-Meteo returned invalid hourly cloud coverage data');
  }

  return value.map((percentage) => {
    if (percentage === null) {
      return null;
    }

    if (
      typeof percentage !== 'number' ||
      !Number.isFinite(percentage) ||
      percentage < 0 ||
      percentage > 100
    ) {
      throw new Error('Open-Meteo returned an invalid cloud coverage percentage');
    }

    return percentage;
  });
}

function normalizeTimestamp(time: unknown): string {
  if (typeof time !== 'string' || time.length === 0) {
    throw new Error('Open-Meteo returned an invalid forecast timestamp');
  }

  if (/([zZ]|[+-]\d{2}:?\d{2})$/.test(time)) {
    return time;
  }

  return `${time}+09:00`;
}

export async function getWeatherForecast({
  latitude,
  longitude,
  model = 'jma_seamless',
  forecastDays = 7,
}: ForecastRequest): Promise<CloudForecast> {
  assertCoordinate('latitude', latitude);
  assertCoordinate('longitude', longitude);

  if (!Number.isInteger(forecastDays) || forecastDays < 1 || forecastDays > 16) {
    throw new Error('forecastDays must be an integer from 1 to 16');
  }

  if (model.trim().length === 0) {
    throw new Error('model must not be empty');
  }

  const params = new URLSearchParams({
    latitude: latitude.toString(),
    longitude: longitude.toString(),
    hourly: HOURLY_VARIABLES.join(','),
    models: model,
    timezone: TIMEZONE,
    forecast_days: forecastDays.toString(),
  });

  const abortController = new AbortController();
  const timeoutId = setTimeout(() => abortController.abort(), 10_000);

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}?${params}`, {
      signal: abortController.signal,
    });
  } catch (error) {
    if (abortController.signal.aborted) {
      throw new Error('Open-Meteo request timed out');
    }
    throw new Error(
      error instanceof Error
        ? `Open-Meteo network request failed: ${error.message}`
        : 'Open-Meteo network request failed',
    );
  } finally {
    clearTimeout(timeoutId);
  }

  let payload: OpenMeteoResponse;
  try {
    payload = (await response.json()) as OpenMeteoResponse;
  } catch {
    throw new Error('Open-Meteo returned invalid JSON');
  }

  if (!response.ok) {
    const reason =
      typeof payload.reason === 'string'
        ? payload.reason
        : 'The forecast request was rejected';
    throw new Error(`Open-Meteo request failed: ${response.status}. ${reason}`);
  }

  if (payload.error) {
    const reason =
      typeof payload.reason === 'string'
        ? payload.reason
        : 'The forecast request was rejected';
    throw new Error(`Open-Meteo request failed: ${reason}`);
  }

  if (
    typeof payload.latitude !== 'number' ||
    typeof payload.longitude !== 'number' ||
    payload.timezone !== TIMEZONE ||
    !payload.hourly ||
    !Array.isArray(payload.hourly.time)
  ) {
    throw new Error('Open-Meteo returned an invalid forecast response');
  }

  const times = payload.hourly.time;
  const total = normalizePercentageArray(payload.hourly.cloud_cover, times.length);
  const low = normalizePercentageArray(payload.hourly.cloud_cover_low, times.length);
  const mid = normalizePercentageArray(payload.hourly.cloud_cover_mid, times.length);
  const high = normalizePercentageArray(payload.hourly.cloud_cover_high, times.length);

  const hours: CloudForecastHour[] = times.map((time, index) => ({
    time: normalizeTimestamp(time),
    totalCloudPct: total[index],
    lowCloudPct: low[index],
    midCloudPct: mid[index],
    highCloudPct: high[index],
  }));

  if (hours.length === 0) {
    throw new Error('Open-Meteo returned an empty forecast');
  }

  return {
    source: 'open-meteo',
    model,
    latitude: payload.latitude,
    longitude: payload.longitude,
    fetchedAt: new Date().toISOString(),
    timezone: TIMEZONE,
    hours,
  };
}

export type { ForecastRequest } from '../types/forecast';
