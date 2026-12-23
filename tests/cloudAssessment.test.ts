import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assessCloudCoverage,
  findObservingWindows,
} from '../src/domain/cloudAssessment.ts';
import type { CloudForecastHour } from '../src/types/forecast.ts';

test('classifies cloud coverage using configured thresholds', () => {
  assert.equal(assessCloudCoverage(20), 'GO');
  assert.equal(assessCloudCoverage(21), 'MAYBE');
  assert.equal(assessCloudCoverage(50), 'MAYBE');
  assert.equal(assessCloudCoverage(51), 'NO_GO');
  assert.equal(assessCloudCoverage(null), 'UNKNOWN');
});

test('groups only consecutive favorable hours into observing windows', () => {
  const hours: CloudForecastHour[] = [
    {
      time: '2026-12-23T18:00:00+09:00',
      totalCloudPct: 10,
      lowCloudPct: null,
      midCloudPct: null,
      highCloudPct: null,
    },
    {
      time: '2026-12-23T19:00:00+09:00',
      totalCloudPct: 30,
      lowCloudPct: null,
      midCloudPct: null,
      highCloudPct: null,
    },
    {
      time: '2026-12-23T20:00:00+09:00',
      totalCloudPct: 80,
      lowCloudPct: null,
      midCloudPct: null,
      highCloudPct: null,
    },
    {
      time: '2026-12-23T21:00:00+09:00',
      totalCloudPct: 0,
      lowCloudPct: null,
      midCloudPct: null,
      highCloudPct: null,
    },
  ];

  const windows = findObservingWindows(hours);

  assert.equal(windows.length, 2);
  assert.equal(windows[0].startTime, '2026-12-23T18:00:00+09:00');
  assert.equal(windows[0].endTime, '2026-12-23T19:00:00+09:00');
  assert.equal(windows[1].startTime, '2026-12-23T21:00:00+09:00');
  assert.equal(windows[1].endTime, '2026-12-23T21:00:00+09:00');
});

test('does not create a window for missing coverage', () => {
  const windows = findObservingWindows([
    {
      time: '2026-12-23T18:00:00+09:00',
      totalCloudPct: null,
      lowCloudPct: null,
      midCloudPct: null,
      highCloudPct: null,
    },
  ]);

  assert.equal(windows.length, 0);
});
