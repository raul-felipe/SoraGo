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

1. User chooses a location (initially manual latitude/longitude with a Japanese default).
2. UI requests a forecast through `weatherService`.
3. Open-Meteo adapter fetches and validates the response.
4. Adapter converts API-specific fields into normalized forecast types.
5. Pure domain functions classify cloud conditions and find observing windows.
6. React components render hourly forecasts, source/model, and recommendations.

## Suggested structure

```text
src/
  components/          # Location form, forecast chart, status, error states
  services/
    openMeteo.ts        # Open-Meteo request and response mapping
  domain/
    cloudAssessment.ts  # Pure forecast evaluation rules
  types/
    forecast.ts         # Provider-independent types
  hooks/
    useForecast.ts      # Fetch lifecycle and state
  App.tsx
  main.tsx
```

Create folders only when needed. Do not scaffold empty features.

## Normalized data contract (conceptual)

```ts
type CloudForecastHour = {
  time: string; // ISO timestamp; preserve API timezone context
  totalCloudPct: number | null;
  lowCloudPct: number | null;
  midCloudPct: number | null;
  highCloudPct: number | null;
};

type CloudForecast = {
  source: 'open-meteo';
  model: string;
  latitude: number;
  longitude: number;
  fetchedAt: string;
  timezone: string;
  hours: CloudForecastHour[];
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

## Error handling and testing

- Handle HTTP errors, timeouts, invalid payloads, missing fields, and empty forecasts.
- Test normalized response mapping with fixtures.
- Unit-test recommendation thresholds, missing data, and observing-window boundaries.
- Never use fabricated forecasts in production; fixtures are for tests only.

## Future extension boundaries (not MVP)

- Astronomy engine: twilight, Moon, target visibility.
- Equipment engine: saved setups, field of view, suitability.
- Seeing engine: separate research/validation effort.
- Firebase: optional authentication, user preferences, and caching when justified.
- Mobile: reuse TypeScript domain logic with React Native; UI will be separate.

## First implementation milestone

For one manually entered location, request a supported Open-Meteo cloud forecast and display hourly total/low/mid/high cloud values with model name, JST times, and clear loading/error states. Do not add scoring, charts, Firebase, or other features until this works.
