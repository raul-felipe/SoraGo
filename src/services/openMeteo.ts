import type {
  CloudForecast,
  WeatherForecastHour,
  ForecastRequest,
} from '../types/forecast';

const BASE_URL = 'https://api.open-meteo.com/v1/forecast';
const TIMEZONE = 'Asia/Tokyo';
const HOURLY_VARIABLES = [
  'cloud_cover',
  'cloud_cover_low',
  'cloud_cover_mid',
  'cloud_cover_high',
  'temperature_2m',
  'apparent_temperature',
  'dew_point_2m',
  'relative_humidity_2m',
  'precipitation',
  'wind_speed_10m',
  'wind_direction_10m',
];

type OpenMeteoResponse = {
  latitude?: unknown;
  longitude?: unknown;
  timezone?: unknown;
  hourly_units?: Record<string, unknown>;
  hourly?: {
    time?: unknown;
    cloud_cover?: unknown;
    cloud_cover_low?: unknown;
    cloud_cover_mid?: unknown;
    cloud_cover_high?: unknown;
    temperature_2m?: unknown;
    apparent_temperature?: unknown;
    dew_point_2m?: unknown;
    relative_humidity_2m?: unknown;
    precipitation?: unknown;
    wind_speed_10m?: unknown;
    wind_direction_10m?: unknown;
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

function normalizeHourlyArray(
  value: unknown,
  length: number,
  field: string,
  minimum: number,
  maximum: number,
  unit: string,
  units: Record<string, unknown> | undefined,
): Array<number | null> {
  if (value === undefined) {
    return Array.from({ length }, () => null);
  }

  if (units?.[field] !== unit) {
    throw new Error(`Open-Meteo returned an invalid unit for ${field}`);
  }
  if (!Array.isArray(value) || value.length !== length) {
    throw new Error(`Open-Meteo returned invalid hourly ${field} data`);
  }

  return value.map((item) => {
    if (item === null) {
      return null;
    }

    if (
      typeof item !== 'number' ||
      !Number.isFinite(item) ||
      item < minimum ||
      item > maximum
    ) {
      throw new Error(`Open-Meteo returned an invalid ${field} value`);
    }

    return item;
  });
}

function normalizeTimestamp(time: unknown): string {
  if (typeof time !== 'string' || time.length === 0) {
    throw new Error('Open-Meteo returned an invalid forecast timestamp');
  }

  const normalizedTime = /([zZ]|[+-]\d{2}:?\d{2})$/.test(time)
    ? time
    : `${time}+09:00`;
  if (!Number.isFinite(Date.parse(normalizedTime))) {
    throw new Error('Open-Meteo returned an invalid forecast timestamp');
  }
  return normalizedTime;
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
    temperature_unit: 'celsius',
    precipitation_unit: 'mm',
    wind_speed_unit: 'ms',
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
  const hourly = payload.hourly;
  const units = payload.hourly_units;
  const normalize = (field: keyof typeof hourly, unit: string, minimum = -Infinity, maximum = Infinity) =>
    normalizeHourlyArray(hourly[field], times.length, field, minimum, maximum, unit, units);
  const total = normalize('cloud_cover', '%', 0, 100);
  const low = normalize('cloud_cover_low', '%', 0, 100);
  const mid = normalize('cloud_cover_mid', '%', 0, 100);
  const high = normalize('cloud_cover_high', '%', 0, 100);
  const temperature = normalize('temperature_2m', '°C');
  const apparent = normalize('apparent_temperature', '°C');
  const dewPoint = normalize('dew_point_2m', '°C');
  const humidity = normalize('relative_humidity_2m', '%', 0, 100);
  const precipitation = normalize('precipitation', 'mm', 0);
  const windSpeed = normalize('wind_speed_10m', 'm/s', 0);
  const windDirection = normalize('wind_direction_10m', '°', 0, 360);

  const hours: WeatherForecastHour[] = times.map((time, index) => ({
    time: normalizeTimestamp(time),
    totalCloudPct: total[index],
    lowCloudPct: low[index],
    midCloudPct: mid[index],
    highCloudPct: high[index],
    temperatureC: temperature[index],
    apparentTemperatureC: apparent[index],
    dewPointC: dewPoint[index],
    relativeHumidityPct: humidity[index],
    precipitationMm: precipitation[index],
    windSpeedMs: windSpeed[index],
    windDirectionDegrees: windDirection[index],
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
    units: {
      cloudCover: '%',
      temperature: '°C',
      relativeHumidity: '%',
      precipitation: 'mm',
      windSpeed: 'm/s',
      windDirection: '°',
    },
    hours,
  };
}

export type { ForecastRequest } from '../types/forecast';
