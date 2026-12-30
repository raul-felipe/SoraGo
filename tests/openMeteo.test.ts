import assert from 'node:assert/strict';
import test from 'node:test';
import { getWeatherForecast } from '../src/services/openMeteo.ts';

test('rejects invalid timestamps instead of returning an unrenderable forecast', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    latitude: 35.6,
    longitude: 139.5,
    timezone: 'Asia/Tokyo',
    hourly: { time: ['invalid-timestamp'] },
  }));
  await assert.rejects(
    getWeatherForecast({ latitude: 35.6, longitude: 139.5 }),
    /invalid forecast timestamp/,
  );
});

test('requests and normalizes weather fields, units and missing values', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json({
    latitude: 35.6,
    longitude: 139.5,
    timezone: 'Asia/Tokyo',
    hourly_units: {
      cloud_cover: '%',
      cloud_cover_low: '%',
      cloud_cover_mid: '%',
      cloud_cover_high: '%',
      temperature_2m: '°C',
      apparent_temperature: '°C',
      dew_point_2m: '°C',
      relative_humidity_2m: '%',
      precipitation: 'mm',
      wind_speed_10m: 'm/s',
      wind_direction_10m: '°',
    },
    hourly: {
      time: ['2026-12-25T00:00', '2026-12-25T01:00'],
      cloud_cover: [30, null],
      cloud_cover_low: [10, 0],
      cloud_cover_mid: [20, 0],
      cloud_cover_high: [30, 0],
      temperature_2m: [6.7, -2.1],
      apparent_temperature: [4.1, null],
      dew_point_2m: [2.2, null],
      relative_humidity_2m: [73, 0],
      precipitation: [0, null],
      wind_speed_10m: [1.5, 0],
      wind_direction_10m: [37, null],
    },
  }));
  const result = await getWeatherForecast({ latitude: 35.6047, longitude: 139.5171 });
  const url = new URL(String(fetchMock.mock.calls[0].arguments[0]));
  assert.equal(url.searchParams.get('models'), 'jma_seamless');
  assert.equal(url.searchParams.get('wind_speed_unit'), 'ms');
  assert.ok(url.searchParams.get('hourly')?.split(',').includes('dew_point_2m'));
  assert.deepEqual(result.units, {
    cloudCover: '%', temperature: '°C', relativeHumidity: '%',
    precipitation: 'mm', windSpeed: 'm/s', windDirection: '°',
  });
  assert.deepEqual(result.hours[0], {
    time: '2026-12-25T00:00+09:00',
    totalCloudPct: 30, lowCloudPct: 10, midCloudPct: 20, highCloudPct: 30,
    temperatureC: 6.7, apparentTemperatureC: 4.1, dewPointC: 2.2,
    relativeHumidityPct: 73, precipitationMm: 0, windSpeedMs: 1.5, windDirectionDegrees: 37,
  });
  assert.equal(result.hours[1].temperatureC, -2.1);
  assert.equal(result.hours[1].apparentTemperatureC, null);
  assert.equal(result.hours[1].windSpeedMs, 0);
  assert.equal(result.hours[1].windDirectionDegrees, null);
});

test('requests the selected JMA model without substituting missing values', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json({
    latitude: 35.6, longitude: 139.5, timezone: 'Asia/Tokyo',
    hourly_units: { cloud_cover: '%' },
    hourly: { time: ['2026-12-29T00:00', '2027-01-03T00:00'], cloud_cover: [30, null] },
  }));
  for (const model of ['jma_gsm', 'jma_msm'] as const) {
    const result = await getWeatherForecast({ latitude: 35.6, longitude: 139.5, model });
    const call = fetchMock.mock.calls[fetchMock.mock.callCount() - 1];
    const url = new URL(String(call.arguments[0]));
    assert.equal(url.searchParams.get('models'), model);
    assert.equal(url.searchParams.get('forecast_days'), '7');
    assert.equal(result.model, model);
    assert.equal(result.hours[0].totalCloudPct, 30);
    assert.equal(result.hours[1].totalCloudPct, null);
  }
});

test('rejects unexpected units and out-of-range weather values', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json({
    latitude: 35.6, longitude: 139.5, timezone: 'Asia/Tokyo',
    hourly_units: { wind_speed_10m: 'km/h' },
    hourly: { time: ['2026-12-25T00:00'], wind_speed_10m: [5] },
  }));
  await assert.rejects(getWeatherForecast({ latitude: 35.6, longitude: 139.5 }), /invalid unit for wind_speed_10m/);
  fetchMock.mock.mockImplementation(async () => Response.json({
    latitude: 35.6, longitude: 139.5, timezone: 'Asia/Tokyo',
    hourly_units: { relative_humidity_2m: '%' },
    hourly: { time: ['2026-12-25T00:00'], relative_humidity_2m: [101] },
  }));
  await assert.rejects(getWeatherForecast({ latitude: 35.6, longitude: 139.5 }), /invalid relative_humidity_2m value/);
});
