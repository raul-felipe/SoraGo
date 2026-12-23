# SoraGo - Project Specification

## 1. Overview

SoraGo (ソラゴー) is a Japanese-first weather forecasting
platform designed for amateur astronomers and astrophotographers.

Its primary purpose is to help users answer:

"Is tonight a good night for astrophotography?"

The platform combines meteorological forecasts and astronomical
conditions to help users make informed observing decisions.

## 2. Target Audience

Primary:

- Amateur astronomers in Japan
- Astrophotographers in Japan

Future:

- International amateur astronomy community

The initial interface will be in Japanese.
The architecture must support additional languages in the future.

## 3. Core Principles

- Prioritize useful information over complex interfaces.
- Present weather predictions with appropriate uncertainty.
- Do not treat forecast estimates as guaranteed conditions.
- Keep meteorological calculations independent of UI components.
- Support multiple weather models in the future.
- Design core logic for reuse in a future mobile application.
- Avoid unnecessary backend dependencies.

## 4. MVP Features

### 4.1 Location Selection

Users can select an observing location.

Initial version:

- Latitude and longitude input
- Default location in Japan

Future:

- Interactive map
- Location search
- Saved observing locations

### 4.2 Cloud Forecast

Data source: Open-Meteo API

Initial weather models:

- JMA MSM
- JMA GSM

Display hourly:

- Total cloud coverage (%)
- Low cloud coverage (%)
- Middle cloud coverage (%)
- High cloud coverage (%)

The system must preserve information about which
forecast model produced each result.

### 4.3 Observing Conditions

Display a simple observing recommendation:

- GO
- MAYBE
- NO GO

Initial recommendations will use cloud coverage.

Thresholds are provisional and must be configurable.

Future versions may consider additional conditions.

### 4.4 Forecast Visualization

Display:

- Hourly cloud coverage
- Cloud coverage by atmospheric layer
- Forecast date and time
- Forecast model

Use Japan Standard Time (JST) for the initial interface.

## 5. Future Features

### 5.1 Astronomical Conditions

- Astronomical twilight
- Moon illumination
- Moon altitude
- Moon position
- Light pollution
- Atmospheric transparency
- Astronomical seeing in arcseconds

Seeing prediction requires further scientific investigation
before implementation.

### 5.2 Equipment Profiles

Users can register:

- Telescopes
- Cameras
- Lenses
- Filters
- Mounts

Users can create multiple equipment combinations.

### 5.3 Observing Opportunities

Display a list of astronomical objects suitable for
the selected location, time, and equipment.

Consider:

- Object visibility
- Target altitude
- Angular size
- Surface brightness
- Moon conditions
- Equipment field of view

SoraGo should help users explore suitable targets,
not automatically decide what they must photograph.

### 5.4 Forecast Model Comparison

Support comparisons between multiple weather models.

Potential models:

- JMA MSM
- JMA GSM
- ECMWF
- GFS

### 5.5 Mobile Application

A future mobile application may be developed
using React Native.

Core forecast calculations should remain reusable
across web and mobile applications.

## 6. Technology Stack

Frontend:

- React
- TypeScript
- Vite

Backend:

- Firebase (when needed)

Hosting:

- Firebase Hosting

Weather Data:

- Open-Meteo

Initial development should not require:

- User authentication
- Database
- Backend server

## 7. Development Priorities

Phase 1:

- Connect to Open-Meteo
- Retrieve hourly cloud forecasts
- Display forecast data

Phase 2:

- Build forecast charts
- Implement GO/MAYBE/NO GO logic
- Add location selection

Phase 3:

- Add Moon and astronomical darkness information
- Improve observing recommendations

Phase 4:

- Add equipment profiles
- Add observing opportunity lists

Phase 5:

- Investigate seeing prediction
- Add advanced meteorological analysis

## 8. Out of Scope for MVP

- User accounts
- Paid subscriptions
- Historical forecast accuracy research
- AI-generated recommendations
- Native mobile applications
- Advanced seeing prediction

## 9. Development Guidelines

- Implement features incrementally.
- Keep the application functional after each iteration.
- Prefer simple solutions.
- Avoid premature optimization.
- Document important architectural decisions.
- Write tests for forecast calculations.
- Do not introduce unnecessary dependencies.
