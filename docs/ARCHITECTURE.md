# SoraGo: Architecture (MVP)

## Goal and scope

Build a small, mobile-friendly Japanese-first React website that fetches hourly cloud forecasts for a selected location in Japan and helps users identify promising observing windows. The MVP requires no backend or user account.

## Initial stack

- React + TypeScript + Vite
- Open-Meteo forecast API (JMA models where supported)
- Firebase Hosting for deployment, later
- Browser local storage only for optional local preferences, later
- No Firestore, Cloud Functions, or Firebase Authentication initially

## Data flow

1. The UI starts with a default location in Japan. The user can search for a Japanese place name or postal code and select a geocoding result.
2. The user selects GSM or MSM (GSM by default); the UI requests that model for the selected coordinates through the Open-Meteo adapter.
3. Open-Meteo adapter fetches and validates the response.
4. Adapter converts API-specific fields into normalized forecast types.
5. Pure display helpers group forecast hours by date in Japan.
6. React components render hourly forecasts and source/model information. Cloud recommendations and observing windows are not displayed yet.

## Suggested structure

```text
src/
  components/          # Forecast overview and hourly details
  services/
    openMeteo.ts        # Open-Meteo request and response mapping
    openMeteoGeocoding.ts # Japanese place search and response mapping
  domain/
    astronomy.ts        # Sun and Moon position at forecast timestamps
    cloudAssessment.ts  # Pure forecast evaluation rules
    forecastDisplay.ts  # JST grouping and display formatting
  types/
    forecast.ts         # Provider-independent types
    location.ts         # Normalized location search result
  App.tsx
  main.tsx
```

Create folders only when needed. Do not scaffold empty features.

The geocoding adapter searches locations in Japan, requests Japanese labels, and
returns an empty list when no places match. Its IDs are GeoNames location IDs.
Open-Meteo searches place names and postal codes, not arbitrary street addresses.
Location data attribution: [GeoNames](https://www.geonames.org).

The model selector requests `jma_gsm` or `jma_msm` explicitly, without combining
them. Both request seven calendar days; MSM has an approximately four-day
forecast horizon, and unavailable hours remain missing. Open-Meteo interpolates
GSM's six-hourly data to hourly values.

## Normalized data contract (conceptual)

```ts
type CloudForecastHour = {
  time: string; // ISO timestamp; preserve API timezone context
  totalCloudPct: number | null;
  lowCloudPct: number | null;
  midCloudPct: number | null;
  highCloudPct: number | null;
};

type WeatherForecastHour = CloudForecastHour & {
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  dewPointC: number | null;
  relativeHumidityPct: number | null;
  precipitationMm: number | null;
  windSpeedMs: number | null;
  windDirectionDegrees: number | null;
};

type CloudForecast = {
  source: 'open-meteo';
  model: string;
  latitude: number;
  longitude: number;
  fetchedAt: string;
  timezone: string;
  hours: WeatherForecastHour[];
};
```

Missing values remain `null`. Percentages are 0–100 when present. Actual API field names and supported models must be checked before implementation.

## Cloud recommendation engine

- A pure function evaluates hourly conditions into `GO`, `MAYBE`, `NO_GO`, or `UNKNOWN`.
- Thresholds live in one configuration object, not UI components.
- Initial rules may use total cloud coverage only; they are experimental.
- Group consecutive favorable hours into observing windows, using timestamp continuity.
- Display forecast uncertainty and model identity; do not imply guaranteed clear skies.

## Time and localization

- Japanese UI, with timezone `Asia/Tokyo` for display.
- Keep internal timestamps unambiguous; do not assume browser timezone equals Japan.
- Keep user-facing strings centralized enough to support English later.

## Sun and Moon timeline

The timeline is computed locally with Astronomy Engine at the selected location,
not the weather model's grid coordinates. Each row represents the state at its
forecast timestamp, not the entire following hour. Sun states use geometric
center altitude: day at or above -50 arcminutes, astronomical night at or
below -18 degrees, and twilight in between. Moon states use the apparent
(refraction-adjusted) altitude of the Moon's center. These calculations assume
a sea-level observer and an unobstructed, level horizon; terrain, buildings, and
local atmospheric conditions are not modeled.

Open-Meteo provides daily sunrise, sunset, moonrise, and moonset fields, but
the timeline also requires astronomical twilight and an instantaneous Moon
state. Astronomy Engine supplies both tracks consistently without another
network request.

## Error handling and testing

- Handle HTTP errors, timeouts, invalid payloads, missing fields, and empty forecasts.
- Test normalized response mapping with fixtures.
- Unit-test recommendation thresholds, missing data, and observing-window boundaries.
- Never use fabricated forecasts in production; fixtures are for tests only.

## Future extension boundaries (not MVP)

- Astronomy engine: target visibility.
- Equipment engine: saved setups, field of view, suitability.
- Seeing engine: separate research/validation effort.
- Firebase: optional authentication, user preferences, and caching when justified.
- Mobile: reuse TypeScript domain logic with React Native; UI will be separate.

## Current UI milestone

For a default or searched location, display a seven-day total-cloud overview and
hourly cloud, temperature, humidity, precipitation, and wind values with model
name, JST times, and clear loading/error states. Weather data comes from
Open-Meteo; missing values are shown as unavailable. The Sun/Moon timeline uses
Astronomy Engine as described above.
Manual coordinates, scoring, target visibility, and Firebase remain
outside this milestone.
