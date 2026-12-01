# Integracja modułów

| Gałąź źródłowa | Rola | Zależności | Pierwsza baza PR | Warunek gotowości |
|---|---|---|---|---|
| `feature/domain` | Domain & QA | Szkielet | `main` | Czyste warstwy i testy domeny przechodzą w Jest |
| `feature/ztm-api` | Data & Security | Domena | `feature/domain` | Zachowana walidacja DTO, mapowanie czasu i kluczy |
| `feature/sqlite-auth` | Data & Security | Domena | `feature/domain` | SQLite inicjalizuje się asynchronicznie, zachowuje WAL, indeksy i haszowanie |
| `feature/favorites-store` | UI & State | Domena | `feature/domain` | Aktualizacja widoku, kolejka zapisu i rollback zachowują dotychczasowe działanie |
| `feature/theme` | UI & State | Szkielet | `main` | Powłoka uruchamia się i przywraca wybrany motyw |
| `feature/native-config` | Hardware & DevOps | Szkielet | `main` | Expo odczytuje zasoby i uprawnienia, a profil preview wskazuje APK |
| `feature/gps` | Hardware & DevOps | Domena | `feature/domain` | Adapter realizuje port i obsługuje odmowę dostępu do lokalizacji |
| `feature/departures-ui` | UI & State | API, SQLite, Zustand, motyw | Wspólna baza UI | Działają trasy odjazdów, konta i ulubionych |
| `feature/map` | Hardware & DevOps | UI, GPS, konfiguracja natywna | Wspólna baza mapy | Działa mostek, wybór obszaru i przejście do odjazdów |

W zespole trzyosobowym jedna osoba łączy role Data & Security oraz Hardware & DevOps.

```text
main -> domain
main -> theme
main -> native-config
domain -> ztm-api, sqlite-auth, favorites-store, gps
ztm-api + sqlite-auth + favorites-store + theme -> departures-ui
departures-ui + gps + native-config -> map
```

## Wczesny przegląd

Gałąź można publikować i przeglądać, gdy jest gotowa do pokazania. W zależnym PR najpierw użyj gałęzi nadrzędnej jako bazy. W przypadku dwóch gałęzi z kilkoma zależnościami wspólne bazy przygotowanych zmian można odczytać z ich historii:

```sh
git rev-parse feature/departures-ui~1
git rev-parse feature/map~1
```

Jeżeli zespół otwiera te PR przed scaleniem zależności, opublikuj wskazane commity jako tymczasowe gałęzie `feature/review-departures-ui-base` i `feature/review-map-base` i użyj ich jako baz PR. Gdy wszystkie zależności znajdą się w `main`, przestaw bazę na `main` i ponownie zweryfikuj diff i wyniki sprawdzeń. Scalanie przy użyciu merge commitów zachowuje SHA zależności. Przy wspólnym wdrożeniu prostego stosu dopuszczalne jest scalenie zrecenzowanego PR do gałęzi nadrzędnej i dostarczenie obu zmian jednym PR do `main`.

## Publikacja i przegląd kodu

1. Właściciel repozytorium publikuje początkowy `main` w pustym repozytorium GitHub, zaprasza członków zespołu i włącza ochronę przed rozpoczęciem integracji.
2. Na GitHub wymagaj Pull Request i co najmniej jednego zatwierdzenia przez inną osobę. Włącz rozwiązywanie dyskusji, zablokuj wymuszony push i usuwanie `main` oraz zastosuj reguły do administratorów, jeśli plan GitHub na to pozwala.
3. Opublikuj gałęzie tematyczne i przypisz je według ról. Autor opisuje zakres i zależności, dołącza log albo zrzut ekranu. Recenzent komentuje konkretne linie, omawia uwagi i zatwierdza zmiany w GitHub. Wybierz merge commit z komunikatem w konwencji Conventional Commits.
4. Przed odbiorem skonfiguruj zespołowy projekt EAS i identyfikatory aplikacji. Profil `preview` służy do wygenerowania APK. Potwierdź działanie na fizycznym telefonie z wyłączonym Metro, również w trybie samolotowym.

[Ochrona gałęzi GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) · [Zmiana podstawy PR](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/changing-the-base-branch-of-a-pull-request)

## Etap UrbanPulse — gałęzie i przegląd

Wszystkie gałęzie z pierwszej tabeli nadal istnieją. Służą jako podstawa i mają status „przeniesiono i zweryfikowano lokalnie”. `main` zachowuje wyłącznie swój pierwszy commit `dd11492`.

| Nowa gałąź | Zakres | Rola | Rodzic / zależności | Pierwsza baza PR | Stan |
|---|---|---|---|---|---|
| `feature/urbanpulse-plan` | Audyt bazowy i plan | Domain & QA | `feature/map` | `feature/map` | Gotowa do review |
| `feature/incident-domain` | Geofencing, typy domeny i testy | Domain & QA | `feature/domain` | `feature/domain` | 18 testów, typy i lint |
| `feature/transit-data` | BB pojazdów, BSK, cache i incydenty w SQLite | Data & Security | `incident-domain`, `ztm-api`, `sqlite-auth` | Wspólna baza `39e6f98` | 27 testów, typy i lint |
| `feature/mobility-ui` | Odjazdy offline, komunikaty, formularz, historia i rollback | UI & State | `feature/map`, `transit-data` | Wspólna baza `9f2e2a1` | 26 testów, typy i lint |
| `feature/live-map` | Pojazdy, Leaflet offline, mostek i GPS | Hardware & DevOps | `feature/mobility-ui` | `feature/mobility-ui` | 28 testów, typy i lint, smoke Chromium w integracji |
| `feature/android-delivery` | Tożsamość, CI i EAS | Hardware & DevOps | `feature/native-config` | `feature/native-config` | Konfiguracja i YAML lokalnie, podpisany APK do wykonania |
| `feature/urbanpulse-audit` | Końcowy audyt, instrukcja integracji i status planu | Domain & QA | `live-map`, ostatni `transit-data`, `android-delivery`, `urbanpulse-plan` | Wspólna baza `1c3273b` | Drzewo integracyjne, 31 testów, eksport Android i iOS |

```text
feature/domain -> incident-domain
incident-domain + ztm-api + sqlite-auth -> transit-data
feature/map + transit-data -> mobility-ui -> live-map
feature/native-config -> android-delivery
feature/map -> urbanpulse-plan
live-map + transit-data (ostatnie poprawki) + android-delivery + urbanpulse-plan -> urbanpulse-audit
```

Stosy można przeglądać równolegle. Gałęzie pojedynczych zależności porównuj od razu z rodzicem. Do przeglądu wielokrotnych zależności zapisz wskazany SHA jako tymczasowy ref `feature/review-*-base`. Po wejściu wszystkich zależności do `main` przestaw bazę istniejącego PR na `main`, przejrzyj odświeżony diff, ponów testy i w razie potrzeby zatwierdzenie. Scalanie typu merge commit zachowuje SHA wymagane przez stos.

Na końcu scalaj gałęzie, gdy ich zależności są gotowe. `incident-domain` i `android-delivery` mogą wejść wcześniej. Po podstawach potrzebne są `transit-data`, `mobility-ui` i `live-map`. `urbanpulse-plan` można przeglądać od gotowego `feature/map`. Końcowa gałąź dokumentacyjna opiera się na zweryfikowanej integracji.

[Plan i status prac](urbanpulse-plan.md) · [Audyt](requirements-audit.md) · [APK i obrona](android-delivery.md)
