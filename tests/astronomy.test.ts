import assert from 'node:assert/strict';
import test from 'node:test';
import { getSkyState } from '../src/domain/astronomy.ts';

const kawasaki = [35.6047, 139.5171] as const;

test('classifies sun and moon around independently published rise and set times', () => {
  // USNO: 2026-12-29 in Kawasaki, sun 06:51/16:37, moon 22:39/10:26 JST.
  const state = (time: string) => getSkyState(`2026-12-29T${time}:00+09:00`, ...kawasaki);
  assert.equal(state('05:00').sun, 'night');
  assert.equal(state('06:00').sun, 'twilight');
  assert.equal(state('07:00').sun, 'day');
  assert.equal(state('17:00').sun, 'twilight');
  assert.equal(state('19:00').sun, 'night');
  assert.equal(state('10:00').moon, 'up');
  assert.equal(state('11:00').moon, 'down');
  assert.equal(state('22:00').moon, 'down');
  assert.equal(state('23:00').moon, 'up');
});

test('uses the selected coordinates and the actual instant rather than local hour', () => {
  const tokyoTime = '2026-12-29T07:00:00+09:00';
  assert.equal(getSkyState(tokyoTime, ...kawasaki).sun, 'day');
  assert.equal(getSkyState(tokyoTime, 26.2124, 127.6809).sun, 'twilight');
  assert.deepEqual(
    getSkyState(tokyoTime, ...kawasaki),
    getSkyState('2026-12-28T22:00:00Z', ...kawasaki),
  );
});

test('rejects invalid coordinates and timestamps', () => {
  assert.throws(() => getSkyState('invalid', ...kawasaki), /timestamp/);
  assert.throws(() => getSkyState('2026-12-29T00:00:00Z', 91, 139), /coordinates/);
});
