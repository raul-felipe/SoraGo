import assert from 'node:assert/strict';
import test from 'node:test';
import { searchLocations } from '../src/services/openMeteoGeocoding.ts';

test('searches Japan in Japanese and normalizes location results', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json({
    results: [
      {
        id: 1850147,
        name: '東京都',
        latitude: 35.6895,
        longitude: 139.69171,
        country: '日本',
        country_code: 'JP',
        admin1: '東京都',
      },
    ],
  }));

  const results = await searchLocations(' 東京 ');
  const url = new URL(String(fetchMock.mock.calls[0].arguments[0]));
  assert.equal(url.origin + url.pathname, 'https://geocoding-api.open-meteo.com/v1/search');
  assert.equal(url.searchParams.get('name'), '東京');
  assert.equal(url.searchParams.get('language'), 'ja');
  assert.equal(url.searchParams.get('countryCode'), 'JP');
  assert.equal(url.searchParams.get('count'), '10');
  assert.deepEqual(results, [{
    id: 1850147,
    name: '東京都',
    latitude: 35.6895,
    longitude: 139.69171,
    country: '日本',
    countryCode: 'JP',
    admin1: '東京都',
    admin2: null,
  }]);
});

test('returns no matches when the API omits results', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ generationtime_ms: 0.1 }));
  assert.deepEqual(await searchLocations('存在しない場所'), []);
});

test('rejects short queries without making a request', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch');
  await assert.rejects(searchLocations('  東  '), /at least two characters/);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('rejects malformed responses and invalid coordinates', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json({ results: null }));
  await assert.rejects(searchLocations('東京'), /invalid geocoding response/);
  fetchMock.mock.mockImplementation(async () => Response.json({
    results: [{ id: 1, name: '東京', latitude: 91, longitude: 139 }],
  }));
  await assert.rejects(searchLocations('東京'), /invalid location data/);
});

test('surfaces provider and network errors', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json(
    { error: true, reason: 'Bad request' },
    { status: 400 },
  ));
  await assert.rejects(searchLocations('東京'), /400: Bad request/);
  fetchMock.mock.mockImplementation(async () => {
    throw new Error('offline');
  });
  await assert.rejects(searchLocations('東京'), /network request failed: offline/);
});
