import assert from 'node:assert/strict';
import test from 'node:test';
import { formatForecastDate, formatForecastTime, groupForecastByJapanDay } from '../src/domain/forecastDisplay.ts';
import type { CloudForecastHour } from '../src/types/forecast.ts';

function hour(time: string, totalCloudPct: number | null): CloudForecastHour {
  return { time, totalCloudPct, lowCloudPct: null, midCloudPct: null, highCloudPct: null };
}

test('groups forecast hours by Japan time, preserving gaps and missing values', () => {
  const hours = [
    hour('2026-12-23T14:00:00Z', 0),
    hour('2026-12-23T15:00:00Z', null),
    hour('2026-12-23T17:00:00Z', 80),
  ];
  const days = groupForecastByJapanDay(hours);
  assert.deepEqual(days.map((day) => day.date), ['2026-12-23', '2026-12-24']);
  assert.equal(days[0].hourSlots[23], hours[0]);
  assert.equal(days[1].hourSlots[0], hours[1]);
  assert.equal(days[1].hourSlots[1], null);
  assert.equal(days[1].hourSlots[2], hours[2]);
  assert.deepEqual(days[1].hours, [hours[1], hours[2]]);
});

test('formats forecast times in Japan regardless of the browser timezone', () => {
  assert.match(formatForecastDate('2026-12-23T15:00:00Z'), /12\/24/);
  assert.equal(formatForecastTime('2026-12-23T15:00:00Z'), '00:00');
});
