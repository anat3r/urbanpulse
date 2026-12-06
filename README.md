# UrbanPulse

UrbanPulse / Stop Scout Pro to zespołowy projekt aplikacji mobilnej w wariancie A. Korzysta z Expo SDK 58, Expo Router i TypeScript. Szkielet `main` uruchamia ekran startowy, a moduły bazowe są przygotowane w osobnych gałęziach.

## Uruchomienie lokalne

Wymagany jest Node.js 24 LTS. Z katalogu repozytorium uruchom:

```sh
npm ci
npm start
npm run lint
npx tsc --noEmit
```

Skrypt `npm test` jest dostępny na gałęziach zawierających testy. Gałąź feature/urbanpulse-audit udostępnia zweryfikowane drzewo integracyjne wariantu A.

## Architektura

- `src/domain` zawiera typy, reguły i porty, a `src/use-cases` korzysta z tych portów przez konstruktor.
- `src/infrastructure` zawiera adaptery API, SQLite, bezpieczeństwa i lokalizacji.
- `src/di` łączy adaptery z przypadkami użycia. `src/store` przechowuje reaktywny stan, a `app`, `components` i `src/presentation` odpowiadają za widoki i nawigację.

[Instrukcja integracji i podział ról](docs/integration.md) · [Plan wariantu A](docs/urbanpulse-plan.md) · [Audyt](docs/requirements-audit.md) · [APK i obrona](docs/android-delivery.md)

Punktem wyjścia jest projekt indywidualny Stop Scout. Kod przeniesiono z drzewa roboczego opartego na commicie `dce9e2cda2f2b87139ee646c62ad87eae1b20c6b`. Obejmuje ono także nowsze pliki mapy, GPS, Jest, profilu EAS, konfiguracji i zasobów. Historia tego repozytorium dokumentuje przeniesienie kodu i późniejszą pracę zespołu.

[Instrukcja zespołowa](https://goluch.github.io/PAL/ProgUrzMobProj.html) · [Instrukcja Stop Scout](https://goluch.github.io/PAL/ProgUrzMob.html)
