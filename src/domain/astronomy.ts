import { Body, Equator, Horizon, Observer } from 'astronomy-engine';

export type SkyState = {
  sun: 'day' | 'twilight' | 'night';
  moon: 'up' | 'down';
};

export function getSkyState(time: string, latitude: number, longitude: number): SkyState {
  const date = new Date(time);
  if (!Number.isFinite(date.getTime())) {
    throw new Error('Invalid astronomy timestamp');
  }
  if (
    !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
    !Number.isFinite(longitude) || longitude < -180 || longitude > 180
  ) {
    throw new Error('Invalid astronomy coordinates');
  }

  const observer = new Observer(latitude, longitude, 0);
  const sun = Equator(Body.Sun, date, observer, true, true);
  const sunAltitude = Horizon(date, observer, sun.ra, sun.dec).altitude;
  const moon = Equator(Body.Moon, date, observer, true, true);
  const moonAltitude = Horizon(date, observer, moon.ra, moon.dec, 'normal').altitude;

  return {
    sun: sunAltitude >= -50 / 60 ? 'day' : sunAltitude > -18 ? 'twilight' : 'night',
    moon: moonAltitude >= 0 ? 'up' : 'down',
  };
}
