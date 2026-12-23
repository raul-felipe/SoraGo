# SoraGo: GitHub Copilot Instructions

## Product context

SoraGo (ソラゴー) is a Japanese-first astronomy weather forecast website for deciding whether to observe or photograph the night sky. Follow `docs/SPEC.md` and `docs/ARCHITECTURE.md`. The MVP is cloud forecasts and observing windows, not seeing prediction or target selection.

## Stack

- React, TypeScript (strict), Vite.
- Firebase Hosting later; no backend, database, or authentication for MVP.
- Open-Meteo for forecast data.
- Prefer existing project dependencies. Ask before adding a major library.

## Coding conventions

- Use functional React components and hooks.
- Keep API calls in `src/services/`, domain types in `src/types/`, pure calculations in `src/domain/`, and UI in `src/components/`.
- Do not import React or Firebase in `src/domain/`.
- Use descriptive names and small, testable functions; avoid `any`.
- Handle loading, empty responses, network errors, and missing forecast values explicitly.
- Do not silently substitute missing weather values with zero.
- Store timestamps as ISO strings or epoch values; display forecast times in `Asia/Tokyo`.
- UI copy is Japanese; identifiers, comments, tests, and technical documentation are English.
- Make layouts usable on mobile screens and keyboard-accessible.

## Weather data rules

- Never invent weather values or silently blend forecast models.
- Preserve model name, requested coordinates, forecast timestamps, units, and retrieval time in normalized results.
- Confirm requested variables and model availability against Open-Meteo documentation before implementing endpoints.
- Keep forecast-source adapters replaceable; do not couple UI to raw API JSON.
- GO/MAYBE/NO GO thresholds are experimental, configurable, and must not be presented as scientifically validated.
- Seeing prediction is out of scope until a defensible model and required input data are confirmed.

## Working with Copilot

- Before implementing a feature, briefly state files to change and assumptions.
- Implement only the requested feature; avoid unrelated refactors.
- Prefer the smallest working change, with appropriate tests for domain logic.
- Do not introduce Firebase services, accounts, storage, or scheduled jobs unless explicitly requested.
- Run available lint, type-check/build, and tests; report what ran and any failures.
- Never claim an API field exists or a command succeeded without checking.
- If a requirement is ambiguous or depends on an unavailable API variable, ask rather than guess.
