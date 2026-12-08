# UrbanPulse

UrbanPulse / Stop Scout Pro to zespołowy projekt aplikacji mobilnej w wariancie A. Korzysta z Expo SDK 58, Expo Router i TypeScript. Gałąź `main` zawiera pełną aplikację.

## Uruchomienie lokalne

Wymagany jest Node.js 24 LTS. Z katalogu repozytorium uruchom:

```sh
npm ci
npm start
npm run lint
npx tsc --noEmit
npm test
```

## Architektura

- `src/domain` zawiera typy, reguły i porty, a `src/use-cases` korzysta z tych portów przez konstruktor.
- `src/infrastructure` zawiera adaptery API, SQLite, bezpieczeństwa i lokalizacji.
- `src/di` łączy adaptery z przypadkami użycia. `src/store` przechowuje reaktywny stan, a `app`, `components` i `src/presentation` odpowiadają za widoki i nawigację.

[Instrukcja integracji i podział ról](docs/integration.md) · [Plan wariantu A](docs/urbanpulse-plan.md) · [Audyt](docs/requirements-audit.md) · [APK i obrona](docs/android-delivery.md)

Projekt rozwija aplikację Stop Scout z instrukcji laboratoryjnej. Zespół przeniósł ją do architektury warstwowej i rozbudował o funkcje wariantu A.

[Instrukcja zespołowa](https://goluch.github.io/PAL/ProgUrzMobProj.html) · [Instrukcja Stop Scout](https://goluch.github.io/PAL/ProgUrzMob.html)
